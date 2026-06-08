/**
 * SSO routes — Azure AD (Microsoft Entra ID) OIDC integration.
 *
 * Per-tenant OIDC config is stored in Organization.oidc.
 * Each tenant provides their own Azure App Registration credentials.
 *
 * Flow:
 *   1. GET  /sso/login?orgId=ORG-001     — redirect to Azure AD login
 *   2. GET  /sso/callback                — Azure calls back here after login
 *   3. POST /sso/config                  — admin saves OIDC settings for their org
 *
 * Environment (global fallback, overridden per-tenant):
 *   OIDC_ISSUER_URL    = https://login.microsoftonline.com/{tenant_id}/v2.0
 *   OIDC_CLIENT_ID     = {app_registration_client_id}
 *   OIDC_CLIENT_SECRET = {app_registration_secret}
 *   OIDC_REDIRECT_URI  = https://api.yourdomain.com/api/v1/sso/callback
 */

const router = require('express').Router();
const crypto = require('crypto');
const Organization = require('../models/Organization.model');
const User = require('../models/User.model');
const UserAudit = require('../models/UserAudit.model');
const { authenticate, authorize } = require('../middleware/auth');
const { encryptString, decryptString } = require('../utils/crypto');
const logger = require('../utils/logger');
const jwt = require('jsonwebtoken');

// openid-client is an optional peer — not required until SSO is enabled
let Issuer, generators;
try {
  const oidcClient = require('openid-client');
  Issuer     = oidcClient.Issuer;
  generators = oidcClient.generators;
} catch (_) { /* package not installed yet */ }

// In-memory state map for PKCE/nonce (Redis in production for multi-instance)
const _stateMap = new Map();

// Aliases so existing references work without changing call sites
const encryptSecret = encryptString;
const decryptSecret = decryptString;

// GET /sso/login?orgId=ORG-001
router.get('/login', async (req, res) => {
  const { orgId } = req.query;
  if (!orgId) return res.status(400).json({ error: 'orgId is required' });

  if (!Issuer) {
    return res.status(501).json({ error: 'openid-client not installed. Run: npm install openid-client' });
  }

  try {
    const org = await Organization.findOne({ orgId }).lean();
    if (!org?.oidc?.enabled) {
      return res.status(400).json({ error: 'SSO is not enabled for this organisation' });
    }

    const clientSecret = decryptSecret(org.oidc.clientSecretEnc);
    const issuer  = await Issuer.discover(org.oidc.issuerUrl);
    const client  = new issuer.Client({
      client_id:     org.oidc.clientId,
      client_secret: clientSecret,
      redirect_uris: [org.oidc.redirectUri || process.env.OIDC_REDIRECT_URI],
      response_types: ['code'],
    });

    const state = generators.state();
    const nonce = generators.nonce();
    _stateMap.set(state, { orgId, nonce, ts: Date.now() });
    setTimeout(() => _stateMap.delete(state), 5 * 60 * 1000); // 5 min TTL

    const authUrl = client.authorizationUrl({
      scope: 'openid profile email',
      state,
      nonce,
    });

    res.redirect(authUrl);
  } catch (err) {
    logger.error('SSO login error:', err);
    res.status(500).json({ error: 'Failed to initiate SSO login' });
  }
});

// GET /sso/callback
router.get('/callback', async (req, res) => {
  const { state, error: oidcError } = req.query;

  if (oidcError) {
    logger.warn('OIDC callback error:', oidcError);
    return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:4200'}/login?error=sso_failed`);
  }

  const stateData = _stateMap.get(state);
  if (!stateData) return res.status(400).json({ error: 'Invalid or expired SSO state' });
  _stateMap.delete(state);

  const { orgId, nonce } = stateData;

  try {
    const org = await Organization.findOne({ orgId }).lean();
    if (!org?.oidc?.enabled) return res.status(400).json({ error: 'SSO not enabled' });

    const clientSecret = decryptSecret(org.oidc.clientSecretEnc);
    const issuer  = await Issuer.discover(org.oidc.issuerUrl);
    const client  = new issuer.Client({
      client_id:     org.oidc.clientId,
      client_secret: clientSecret,
      redirect_uris: [org.oidc.redirectUri || process.env.OIDC_REDIRECT_URI],
      response_types: ['code'],
    });

    const params   = client.callbackParams(req);
    const tokenSet = await client.callback(org.oidc.redirectUri || process.env.OIDC_REDIRECT_URI, params, { state, nonce });
    const claims   = tokenSet.claims();

    // Map Azure AD groups → NKAIZEN role
    const groups     = claims.groups || [];
    const roleMappings = org.oidc.roleMappings || {};
    const mappedRole = groups.map(g => roleMappings[g]).find(Boolean) || 'employee';

    // Upsert user in NKAIZEN
    let user = await User.findOne({ email: claims.email, orgId });
    if (!user) {
      user = await User.create({
        email:    claims.email,
        name:     claims.name || claims.preferred_username,
        orgId,
        role:     mappedRole,
        isActive: true,
        ssoProvider: 'azure_ad',
        ssoSub:      claims.sub,
        mustChangePassword: false,
      });
    } else {
      user.role = mappedRole;
      user.ssoSub = claims.sub;
      await user.save();
    }

    const accessToken = jwt.sign(
      { id: user._id, orgId, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    await UserAudit.create({
      userId: user._id, orgId, action: 'sso_login',
      performedBy: user._id, ipAddress: req.ip, severity: 'info',
      metadata: { provider: 'azure_ad', email: claims.email }
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
    res.redirect(`${frontendUrl}/sso-complete?token=${accessToken}`);

  } catch (err) {
    logger.error('SSO callback error:', err);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:4200'}/login?error=sso_failed`);
  }
});

// GET /sso/config — get current SSO settings (admin)
router.get('/config', authenticate, authorize(['master', 'super_admin', 'admin']), async (req, res) => {
  try {
    const org = await Organization.findOne({ orgId: req.user.orgId })
      .select('oidc subscription').lean();
    if (!org) return res.status(404).json({ error: 'Organisation not found' });

    const safe = { ...org.oidc };
    delete safe.clientSecretEnc; // never expose encrypted secret
    safe.clientSecretSet = !!(org.oidc?.clientSecretEnc);

    res.json({ oidc: safe, plan: org.subscription?.plan });
  } catch (err) {
    logger.error('SSO config GET error:', err);
    res.status(500).json({ error: 'Failed to fetch SSO config' });
  }
});

// PUT /sso/config — save OIDC settings (admin, enterprise plan required)
router.put('/config', authenticate, authorize(['master', 'super_admin', 'admin']), async (req, res) => {
  const { issuerUrl, clientId, clientSecret, redirectUri, roleMappings, enabled, scimEnabled } = req.body;

  try {
    const org = await Organization.findOne({ orgId: req.user.orgId });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });

    const privilegedRoles = ['master', 'super_admin'];
    const allowedPlans    = ['enterprise', 'premium', 'basic'];
    const planAllowed     = allowedPlans.includes(org.subscription?.plan);
    const roleAllowed     = privilegedRoles.includes(req.user.role);
    if (!planAllowed && !roleAllowed) {
      return res.status(402).json({ error: 'SSO configuration requires a Basic plan or higher.' });
    }

    if (!org.oidc) org.oidc = {};
    if (issuerUrl)    org.oidc.issuerUrl    = issuerUrl;
    if (clientId)     org.oidc.clientId     = clientId;
    if (clientSecret) org.oidc.clientSecretEnc = encryptSecret(clientSecret);
    if (redirectUri)  org.oidc.redirectUri  = redirectUri;
    if (roleMappings) org.oidc.roleMappings = roleMappings;
    if (typeof enabled === 'boolean')     org.oidc.enabled     = enabled;
    if (typeof scimEnabled === 'boolean') org.oidc.scimEnabled = scimEnabled;

    // Generate SCIM bearer token if enabling SCIM for the first time
    if (scimEnabled && !org.oidc.scimToken) {
      org.oidc.scimToken = crypto.randomBytes(32).toString('hex');
    }

    await org.save();

    await UserAudit.create({
      userId: req.user._id || req.user.id, orgId: req.user.orgId,
      action: 'sso_config_updated', entity: 'Organization', entityId: org.orgId,
      performedBy: req.user._id || req.user.id, ipAddress: req.ip, severity: 'warning'
    });

    res.json({
      message: 'SSO configuration saved',
      scimToken: scimEnabled && org.oidc.scimToken ? org.oidc.scimToken : undefined
    });
  } catch (err) {
    logger.error('SSO config PUT error:', err);
    res.status(500).json({ error: 'Failed to save SSO config' });
  }
});

module.exports = router;
