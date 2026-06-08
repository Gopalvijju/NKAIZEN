/**
 * Billing routes — dual gateway: Razorpay (India/INR) + Square (sandbox/international).
 *
 * Plans:
 *   free        → trial / free tier
 *   basic       → Starter   ₹4,999/mo  | $59/mo   — up to 50 employees
 *   premium     → Growth    ₹14,999/mo | $179/mo  — up to 500 employees
 *   enterprise  → Custom pricing via sales
 *
 * Gateway selection: set PAYMENT_GATEWAY=square in .env to use Square (testing).
 * Defaults to razorpay.
 *
 * Razorpay env: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET,
 *               RAZORPAY_PLAN_BASIC, RAZORPAY_PLAN_PREMIUM
 * Square env:   SQUARE_ACCESS_TOKEN, SQUARE_ENVIRONMENT (sandbox|production),
 *               SQUARE_WEBHOOK_SIGNATURE_KEY,
 *               SQUARE_PLAN_BASIC, SQUARE_PLAN_PREMIUM  (subscription plan IDs)
 */

const router = require('express').Router();
const crypto = require('crypto');
const Organization = require('../models/Organization.model');
const UserAudit = require('../models/UserAudit.model');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../utils/logger');

// ── Razorpay (optional peer) ───────────────────────────────────────────────
let Razorpay;
try { Razorpay = require('razorpay'); } catch (_) { /* not installed */ }

function getRazorpayInstance() {
  if (!Razorpay) throw new Error('razorpay package not installed. Run: npm install razorpay');
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

// ── Square (optional peer) ─────────────────────────────────────────────────
let SquareClient;
try { ({ Client: SquareClient } = require('square')); } catch (_) { /* not installed */ }

function getSquareClient() {
  if (!SquareClient) throw new Error('square package not installed. Run: npm install square');
  const env = process.env.SQUARE_ENVIRONMENT || 'sandbox';
  return new SquareClient({
    accessToken: process.env.SQUARE_ACCESS_TOKEN,
    environment: env === 'production' ? 'production' : 'sandbox'
  });
}

function activeGateway() {
  return (process.env.PAYMENT_GATEWAY || 'razorpay').toLowerCase();
}

// ── Plan definitions (dual currency) ──────────────────────────────────────
const PLANS = {
  basic:      { label: 'Starter',    price: 499900, priceINR: 499900, priceUSD: 5900, currency: 'INR', maxSeats: 50  },
  premium:    { label: 'Growth',     price: 1499900, priceINR: 1499900, priceUSD: 17900, currency: 'INR', maxSeats: 500 },
  enterprise: { label: 'Enterprise', price: null, priceINR: null, priceUSD: null, currency: 'INR', maxSeats: null }
};

// GET /billing/plans — public plan listing
router.get('/plans', (_req, res) => {
  res.json({ plans: PLANS });
});

// GET /billing/status — current org subscription info
router.get('/status', authenticate, async (req, res) => {
  try {
    const org = await Organization.findOne({ orgId: req.user.orgId })
      .select('subscription oidc.scimEnabled name orgId').lean();
    if (!org) return res.status(404).json({ error: 'Organisation not found' });
    res.json({ subscription: org.subscription, org: { name: org.name, orgId: org.orgId } });
  } catch (err) {
    logger.error('billing status error:', err);
    res.status(500).json({ error: 'Failed to fetch billing status' });
  }
});

// POST /billing/subscribe — create or upgrade Razorpay subscription
router.post('/subscribe', authenticate, authorize(['master', 'super_admin', 'admin']), async (req, res) => {
  const { plan, seats } = req.body;
  if (!plan || !PLANS[plan]) return res.status(400).json({ error: 'Invalid plan. Choose: basic, premium, enterprise' });

  try {
    const org = await Organization.findOne({ orgId: req.user.orgId });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });

    const rzp = getRazorpayInstance();

    // Create/reuse Razorpay customer
    let customerId = org.subscription?.razorpayCustomerId;
    if (!customerId) {
      const customer = await rzp.customers.create({
        name:  org.name,
        email: org.contact?.email || req.user.email,
        notes: { orgId: req.user.orgId }
      });
      customerId = customer.id;
    }

    // Create subscription order (Razorpay recurring)
    const razorpayPlanId = process.env[`RAZORPAY_PLAN_${plan.toUpperCase()}`];
    if (!razorpayPlanId) {
      return res.status(400).json({ error: `Razorpay plan ID not configured for "${plan}". Set RAZORPAY_PLAN_${plan.toUpperCase()} in env.` });
    }

    const subscription = await rzp.subscriptions.create({
      plan_id:        razorpayPlanId,
      customer_notify: 1,
      quantity:       seats || 1,
      total_count:    12,
      notes:          { orgId: req.user.orgId, plan }
    });

    org.subscription.plan              = plan;
    org.subscription.status            = 'trialing';
    org.subscription.razorpayCustomerId   = customerId;
    org.subscription.razorpaySubscriptionId = subscription.id;
    org.subscription.paymentGateway    = 'razorpay';
    org.subscription.purchasedSeats    = seats || PLANS[plan].maxSeats || 50;
    await org.save();

    await UserAudit.create({
      userId:      req.user._id || req.user.id,
      orgId:       req.user.orgId,
      action:      'subscription_created',
      entity:      'Organization',
      entityId:    org.orgId,
      performedBy: req.user._id || req.user.id,
      ipAddress:   req.ip,
      severity:    'info',
      metadata:    { plan, subscriptionId: subscription.id }
    });

    res.json({
      message:        'Subscription created',
      subscriptionId: subscription.id,
      shortUrl:       subscription.short_url,
      plan
    });

  } catch (err) {
    logger.error('billing subscribe error:', err);
    res.status(500).json({ error: err.message || 'Failed to create subscription' });
  }
});

// POST /billing/webhook — Razorpay event receiver
// Must be mounted with express.raw() to preserve body for signature verification
router.post('/webhook', express_raw_body_passthrough, async (req, res) => {
  const signature  = req.headers['x-razorpay-signature'];
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (webhookSecret) {
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest('hex');
    if (signature !== expected) {
      logger.warn('Razorpay webhook: invalid signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }
  }

  let event;
  try { event = JSON.parse(req.body); } catch (_) {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  const payload = event.payload?.subscription?.entity || {};
  const subId   = payload.id;
  const notes   = payload.notes || {};
  const orgId   = notes.orgId;

  logger.info(`Razorpay webhook: ${event.event} for org=${orgId} sub=${subId}`);

  if (!orgId) return res.json({ received: true });

  try {
    const org = await Organization.findOne({ orgId });
    if (!org) return res.json({ received: true });

    switch (event.event) {
    case 'subscription.activated':
      org.subscription.status    = 'active';
      org.subscription.expiresAt = new Date(payload.current_end * 1000);
      break;
    case 'subscription.charged':
      org.subscription.status    = 'active';
      org.subscription.expiresAt = new Date(payload.current_end * 1000);
      break;
    case 'subscription.halted':
      org.subscription.status = 'past_due';
      break;
    case 'subscription.cancelled':
      org.subscription.status = 'canceled';
      break;
    case 'subscription.pending':
      org.subscription.status = 'past_due';
      break;
    }

    await org.save();
    res.json({ received: true });
  } catch (err) {
    logger.error('Razorpay webhook processing error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// DELETE /billing/cancel — cancel subscription
router.delete('/cancel', authenticate, authorize(['master', 'super_admin', 'admin']), async (req, res) => {
  try {
    const org = await Organization.findOne({ orgId: req.user.orgId });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });

    const subId = org.subscription?.razorpaySubscriptionId;
    if (subId) {
      const rzp = getRazorpayInstance();
      await rzp.subscriptions.cancel(subId, false); // false = cancel at period end
    }

    org.subscription.status = 'canceled';
    await org.save();

    await UserAudit.create({
      userId:      req.user._id || req.user.id,
      orgId:       req.user.orgId,
      action:      'subscription_canceled',
      entity:      'Organization',
      entityId:    org.orgId,
      performedBy: req.user._id || req.user.id,
      ipAddress:   req.ip,
      severity:    'warning'
    });

    res.json({ message: 'Subscription canceled. Access continues until current period ends.' });
  } catch (err) {
    logger.error('billing cancel error:', err);
    res.status(500).json({ error: err.message || 'Failed to cancel subscription' });
  }
});

// ── SQUARE ROUTES ────────────────────────────────────────────────────────────

// POST /billing/square/subscribe — create Square subscription (sandbox/production)
router.post('/square/subscribe', authenticate, authorize(['master', 'super_admin', 'admin']), async (req, res) => {
  const { plan, cardNonce } = req.body;
  if (!plan || !PLANS[plan]) return res.status(400).json({ error: 'Invalid plan. Choose: basic, premium, enterprise' });
  if (!cardNonce) return res.status(400).json({ error: 'cardNonce is required (from Square Web Payments SDK)' });

  try {
    const org = await Organization.findOne({ orgId: req.user.orgId });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });

    const sq = getSquareClient();

    // 1. Create or reuse Square customer
    let squareCustomerId = org.subscription?.squareCustomerId;
    if (!squareCustomerId) {
      const { result } = await sq.customersApi.createCustomer({
        emailAddress: org.contact?.email || req.user.email,
        companyName:  org.name,
        note:         `orgId:${req.user.orgId}`
      });
      squareCustomerId = result.customer.id;
    }

    // 2. Create card on file using the nonce
    const { result: cardResult } = await sq.cardsApi.createCard({
      idempotencyKey: `${req.user.orgId}-${Date.now()}`,
      sourceId: cardNonce,
      card: { customerId: squareCustomerId }
    });
    const cardId = cardResult.card.id;

    // 3. Create subscription
    const planId = process.env[`SQUARE_PLAN_${plan.toUpperCase()}`];
    if (!planId) return res.status(400).json({ error: `Square plan ID not configured. Set SQUARE_PLAN_${plan.toUpperCase()} in env.` });

    const { result: subResult } = await sq.subscriptionsApi.createSubscription({
      idempotencyKey:       `sub-${req.user.orgId}-${Date.now()}`,
      locationId:           process.env.SQUARE_LOCATION_ID,
      planVariationId:      planId,
      customerId:           squareCustomerId,
      cardId,
      startDate:            new Date().toISOString().split('T')[0]
    });

    org.subscription.plan              = plan;
    org.subscription.status            = 'trialing';
    org.subscription.squareCustomerId  = squareCustomerId;
    org.subscription.squareSubscriptionId = subResult.subscription.id;
    org.subscription.paymentGateway    = 'square';
    org.subscription.purchasedSeats    = PLANS[plan].maxSeats || 50;
    await org.save();

    await UserAudit.create({
      userId: req.user._id || req.user.id, orgId: req.user.orgId,
      action: 'subscription_created', entity: 'Organization', entityId: org.orgId,
      performedBy: req.user._id || req.user.id, ipAddress: req.ip, severity: 'info',
      metadata: { plan, gateway: 'square', subscriptionId: subResult.subscription.id }
    });

    res.json({ message: 'Square subscription created', subscriptionId: subResult.subscription.id, plan });
  } catch (err) {
    logger.error('square subscribe error:', err);
    res.status(500).json({ error: err.message || 'Failed to create Square subscription' });
  }
});

// POST /billing/square/webhook — Square event receiver
router.post('/square/webhook', express_raw_body_passthrough, async (req, res) => {
  const sigHeader = req.headers['x-square-hmacsha256-signature'];
  const sigKey    = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;

  if (sigKey && sigHeader) {
    const expected = crypto.createHmac('sha256', sigKey).update(req.body).digest('base64');
    if (sigHeader !== expected) {
      logger.warn('Square webhook: invalid signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }
  }

  let event;
  try { event = JSON.parse(req.body); } catch (_) {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  logger.info(`Square webhook: ${event.type}`);
  const sub = event.data?.object?.subscription;
  if (!sub) return res.json({ received: true });

  try {
    const org = await Organization.findOne({ squareSubscriptionId: sub.id });
    if (!org) return res.json({ received: true });

    if (event.type === 'subscription.updated') {
      const status = sub.status;
      if (status === 'ACTIVE')   org.subscription.status = 'active';
      if (status === 'CANCELED') org.subscription.status = 'canceled';
      if (status === 'PAUSED')   org.subscription.status = 'past_due';
      await org.save();
    }
    res.json({ received: true });
  } catch (err) {
    logger.error('Square webhook error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// GET /billing/gateway — returns active gateway for frontend
router.get('/gateway', (_req, res) => {
  res.json({ gateway: activeGateway(), environment: process.env.SQUARE_ENVIRONMENT || 'sandbox' });
});

// Raw body passthrough for webhook signature verification
function express_raw_body_passthrough(req, res, next) {
  if (req.body && Buffer.isBuffer(req.body)) return next();
  let data = '';
  req.setEncoding('utf8');
  req.on('data', chunk => { data += chunk; });
  req.on('end', () => { req.body = data; next(); });
}

module.exports = router;
