/**
 * SCIM 2.0 MVP — Users endpoint only (RFC 7644).
 * Allows Azure AD to provision/deprovision employee accounts automatically.
 *
 * Auth: Bearer token stored in Organization.oidc.scimToken
 *       Set via PUT /api/v1/sso/config { scimEnabled: true }
 *
 * Azure AD SCIM provisioning config:
 *   Tenant URL : https://api.yourdomain.com/api/v1/scim/v2
 *   Secret Token: (value from Organization.oidc.scimToken)
 *
 * Supported operations (MVP):
 *   GET    /scim/v2/Users        — list users
 *   POST   /scim/v2/Users        — create/provision user
 *   GET    /scim/v2/Users/:id    — get user
 *   PATCH  /scim/v2/Users/:id    — update (activate/deactivate)
 *   DELETE /scim/v2/Users/:id    — deprovision
 */

const router = require('express').Router();
const Organization = require('../models/Organization.model');
const User = require('../models/User.model');
const UserAudit = require('../models/UserAudit.model');
const logger = require('../utils/logger');

const SCIM_CONTENT_TYPE = 'application/scim+json';

// ── SCIM bearer auth middleware ───────────────────────────────────────────────
async function scimAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    return res.status(401).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(401, 'Unauthorized'));
  }

  const token = auth.slice(7);
  const orgId = req.headers['x-org-id'] || req.query.orgId;

  if (!orgId) {
    return res.status(400).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(400, 'x-org-id header required'));
  }

  try {
    const org = await Organization.findOne({ orgId }).lean();
    if (!org?.oidc?.scimEnabled || !org?.oidc?.scimToken) {
      return res.status(403).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(403, 'SCIM is not enabled for this organisation'));
    }

    if (org.oidc.scimToken !== token) {
      return res.status(401).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(401, 'Invalid SCIM token'));
    }

    req.scimOrgId = orgId;
    next();
  } catch (err) {
    logger.error('SCIM auth error:', err);
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, 'Internal error'));
  }
}

function scimError(status, detail) {
  return {
    schemas: ['urn:ietf:params:scim:api:messages:2.0:Error'],
    status: String(status),
    detail
  };
}

function toScimUser(user, req) {
  const base = `${req.protocol}://${req.get('host')}${req.baseUrl}`;
  return {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
    id:       user._id.toString(),
    userName: user.email,
    name: {
      formatted:  user.name,
      familyName: user.name?.split(' ').slice(1).join(' ') || '',
      givenName:  user.name?.split(' ')[0] || ''
    },
    emails:  [{ value: user.email, primary: true, type: 'work' }],
    active:  user.isActive !== false,
    externalId: user.ssoSub || null,
    meta: {
      resourceType: 'User',
      location:     `${base}/Users/${user._id}`,
      created:      user.createdAt,
      lastModified: user.updatedAt
    }
  };
}

// GET /scim/v2/Users
router.get('/Users', scimAuth, async (req, res) => {
  try {
    const { startIndex = 1, count = 100, filter } = req.query;
    const query = { orgId: req.scimOrgId };

    // Basic filter: userName eq "email@example.com"
    if (filter) {
      const m = filter.match(/userName\s+eq\s+"([^"]+)"/i);
      if (m) query.email = m[1];
    }

    const skip  = Math.max(0, parseInt(startIndex, 10) - 1);
    const limit = Math.min(200, parseInt(count, 10));

    const [users, total] = await Promise.all([
      User.find(query).skip(skip).limit(limit).lean(),
      User.countDocuments(query)
    ]);

    res.set('Content-Type', SCIM_CONTENT_TYPE).json({
      schemas:      ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
      totalResults: total,
      startIndex:   parseInt(startIndex, 10),
      itemsPerPage: limit,
      Resources:    users.map(u => toScimUser(u, req))
    });
  } catch (err) {
    logger.error('SCIM list users error:', err);
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, err.message));
  }
});

// POST /scim/v2/Users — provision user from Azure AD
router.post('/Users', scimAuth, async (req, res) => {
  const { userName, name, emails, active, externalId } = req.body;
  const email = userName || emails?.[0]?.value;
  if (!email) {
    return res.status(400).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(400, 'userName is required'));
  }

  try {
    const existing = await User.findOne({ email, orgId: req.scimOrgId });
    if (existing) {
      return res.status(409).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(409, 'User already exists'));
    }

    const fullName = name?.formatted || `${name?.givenName || ''} ${name?.familyName || ''}`.trim() || email;
    const tempPw   = require('crypto').randomBytes(16).toString('hex');

    const user = await User.create({
      email,
      name:     fullName,
      orgId:    req.scimOrgId,
      role:     'employee',
      isActive: active !== false,
      ssoSub:   externalId,
      ssoProvider: 'azure_ad',
      mustChangePassword: false,
      password: tempPw,
    });

    await UserAudit.create({
      userId: user._id, orgId: req.scimOrgId, action: 'scim_user_provisioned',
      entity: 'User', entityId: user._id.toString(),
      performedBy: user._id, severity: 'info',
      metadata: { email, externalId }
    });

    res.status(201).set('Content-Type', SCIM_CONTENT_TYPE).json(toScimUser(user, req));
  } catch (err) {
    logger.error('SCIM create user error:', err);
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, err.message));
  }
});

// GET /scim/v2/Users/:id
router.get('/Users/:id', scimAuth, async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, orgId: req.scimOrgId }).lean();
    if (!user) return res.status(404).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(404, 'User not found'));
    res.set('Content-Type', SCIM_CONTENT_TYPE).json(toScimUser(user, req));
  } catch (err) {
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, err.message));
  }
});

// PATCH /scim/v2/Users/:id — activate/deactivate (most common Azure AD operation)
router.patch('/Users/:id', scimAuth, async (req, res) => {
  const ops = req.body?.Operations || [];
  try {
    const user = await User.findOne({ _id: req.params.id, orgId: req.scimOrgId });
    if (!user) return res.status(404).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(404, 'User not found'));

    for (const op of ops) {
      if (op.op?.toLowerCase() === 'replace') {
        const val = op.value;
        if (typeof val.active === 'boolean') user.isActive = val.active;
        if (val.userName) user.email = val.userName;
        if (val['name.formatted']) user.name = val['name.formatted'];
        if (val.externalId) user.ssoSub = val.externalId;
      }
    }
    await user.save();

    await UserAudit.create({
      userId: user._id, orgId: req.scimOrgId, action: 'scim_user_updated',
      entity: 'User', entityId: user._id.toString(),
      performedBy: user._id, severity: 'info'
    });

    res.set('Content-Type', SCIM_CONTENT_TYPE).json(toScimUser(user, req));
  } catch (err) {
    logger.error('SCIM patch user error:', err);
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, err.message));
  }
});

// DELETE /scim/v2/Users/:id — deprovision (soft delete)
router.delete('/Users/:id', scimAuth, async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, orgId: req.scimOrgId });
    if (!user) return res.status(404).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(404, 'User not found'));

    user.isActive = false;
    await user.save();

    await UserAudit.create({
      userId: user._id, orgId: req.scimOrgId, action: 'scim_user_deprovisioned',
      entity: 'User', entityId: user._id.toString(),
      performedBy: user._id, severity: 'warning',
      metadata: { email: user.email }
    });

    res.status(204).send();
  } catch (err) {
    logger.error('SCIM delete user error:', err);
    res.status(500).set('Content-Type', SCIM_CONTENT_TYPE).json(scimError(500, err.message));
  }
});

module.exports = router;
