/**
 * SaaS plan enforcement — sits after authenticate, before route handlers.
 * Blocks requests from orgs with expired/canceled subscriptions and enforces
 * per-plan rate limits and seat counts.
 */

const rateLimit = require('express-rate-limit');
const Organization = require('../models/Organization.model');
const logger = require('../utils/logger');

const PLAN_LIMITS = {
  free:       { maxSeats: 5,           ratePerMin: 60,   label: 'Free' },
  basic:      { maxSeats: 50,          ratePerMin: 120,  label: 'Starter' },
  premium:    { maxSeats: 500,         ratePerMin: 500,  label: 'Growth' },
  enterprise: { maxSeats: Infinity,    ratePerMin: 2000, label: 'Enterprise' },
};

// Per-org rate limiters — created lazily so we don't allocate for every tenant upfront
const _orgLimiters = new Map();

function getOrgLimiter(orgId, ratePerMin) {
  const key = `${orgId}:${ratePerMin}`;
  if (!_orgLimiters.has(key)) {
    _orgLimiters.set(key, rateLimit({
      windowMs: 60 * 1000,
      max: ratePerMin,
      keyGenerator: (req) => req.user?.orgId || req.ip,
      message: { error: 'Rate limit exceeded for your subscription plan. Please upgrade.' },
      standardHeaders: true,
      legacyHeaders: false,
    }));
  }
  return _orgLimiters.get(key);
}

// Skip enforcement in dev/test unless ENFORCE_PLANS=true
function shouldSkip() {
  const env = process.env.NODE_ENV;
  return (env === 'development' || env === 'test') && process.env.ENFORCE_PLANS !== 'true';
}

/**
 * Main enforcement middleware.
 * Attaches org + plan info to req, blocks expired/canceled orgs.
 */
async function enforcePlan(req, res, next) {
  if (shouldSkip()) return next();
  if (!req.user) return next(); // auth middleware handles unauthenticated

  // Master role bypasses all plan checks
  if (req.user.role === 'master') return next();

  try {
    const org = await Organization.findOne({ orgId: req.user.orgId }).lean();
    if (!org || !org.isActive) {
      return res.status(403).json({ error: 'Organisation account is inactive. Contact support.' });
    }

    const sub = org.subscription || {};
    const status = sub.status || 'active';

    if (status === 'canceled') {
      return res.status(402).json({ error: 'Subscription canceled. Please renew to continue.' });
    }

    if (status === 'past_due') {
      return res.status(402).json({ error: 'Payment overdue. Please update your payment method.' });
    }

    if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) {
      return res.status(402).json({ error: 'Subscription expired. Please renew.' });
    }

    req.org = org;
    req.planLimits = PLAN_LIMITS[sub.plan] || PLAN_LIMITS.free;

    // Apply per-org rate limit
    const limiter = getOrgLimiter(req.user.orgId, req.planLimits.ratePerMin);
    return limiter(req, res, next);

  } catch (err) {
    logger.error('planEnforcement error:', err);
    next(); // fail-open to avoid blocking on DB error
  }
}

/**
 * Seat-limit gate — call on HR employee creation endpoints.
 * Usage: router.post('/employees', authenticate, seatLimitGate, createEmployee)
 */
async function seatLimitGate(req, res, next) {
  if (shouldSkip()) return next();
  if (!req.user) return next();
  if (req.user.role === 'master') return next();

  try {
    const org = req.org || await Organization.findOne({ orgId: req.user.orgId }).lean();
    if (!org) return next();

    const plan = org.subscription?.plan || 'free';
    const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
    if (limits.maxSeats === Infinity) return next();

    const User = require('../models/User.model');
    const activeCount = await User.countDocuments({ orgId: req.user.orgId, isActive: true });

    if (activeCount >= limits.maxSeats) {
      return res.status(402).json({
        error: `Seat limit reached (${limits.maxSeats} on ${limits.label} plan). Upgrade to add more employees.`,
        currentSeats: activeCount,
        maxSeats: limits.maxSeats,
        plan
      });
    }
    next();
  } catch (err) {
    logger.error('seatLimitGate error:', err);
    next();
  }
}

module.exports = { enforcePlan, seatLimitGate, PLAN_LIMITS };
