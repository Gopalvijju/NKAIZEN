/**
 * Integration tests: billing.routes.js
 *
 * Key notes:
 *  - billing.routes.js requires auth and models at module top — use jest.mock(), not DI
 *  - authorize() is called with an array arg; mock returns a flat pass-through
 *  - Organization.findOne() shape varies: some routes call .select().lean(), others call
 *    direct await + .save() — configure per test
 *  - Webhook uses its own raw-body middleware; do NOT mount express.json() for those tests
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'testsecret';
process.env.RAZORPAY_PLAN_BASIC = 'plan_basic_id';
process.env.RAZORPAY_PLAN_PREMIUM = 'plan_premium_id';

const request = require('supertest');
const express = require('express');
const crypto = require('crypto');

// Mock dependencies before any require of the router
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { _id: 'user123', id: 'user123', orgId: 'ORG-001', role: 'master', email: 'admin@test.com' };
    req.orgId = 'ORG-001';
    next();
  },
  authorize: () => (_req, _res, next) => next()
}));

jest.mock('../src/models/Organization.model', () => ({
  findOne: jest.fn()
}));

jest.mock('../src/models/UserAudit.model', () => ({
  create: jest.fn().mockResolvedValue({})
}));

jest.mock('../src/utils/logger', () => ({
  info:  jest.fn(),
  warn:  jest.fn(),
  error: jest.fn(),
  debug: jest.fn()
}));

jest.mock('razorpay', () => {
  return function RazorpayMock() {
    return {
      subscriptions: {
        create: jest.fn().mockResolvedValue({ id: 'sub_test123', status: 'created', short_url: 'https://rzp.io/short' }),
        cancel: jest.fn().mockResolvedValue({})
      },
      customers: {
        create: jest.fn().mockResolvedValue({ id: 'cust_test456' })
      }
    };
  };
}, { virtual: true });

const Organization = require('../src/models/Organization.model');
const billingRouter = require('../src/routes/billing.routes');

// Helper: build Express app WITH json middleware (most routes)
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/billing', billingRouter);
  return app;
}

// Helper: build Express app WITHOUT json middleware (webhook raw body)
function makeRawApp() {
  const app = express();
  app.use('/billing', billingRouter);
  return app;
}

afterEach(() => jest.clearAllMocks());

// GET /billing/plans
describe('GET /billing/plans', () => {
  test('returns plan listing with basic, premium, enterprise keys', async () => {
    const res = await request(makeApp())
      .get('/billing/plans')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('plans');
    expect(res.body.plans).toHaveProperty('basic');
    expect(res.body.plans).toHaveProperty('premium');
    expect(res.body.plans).toHaveProperty('enterprise');
  });

  test('plan entries contain label and price fields', async () => {
    const res = await request(makeApp()).get('/billing/plans');

    expect(res.statusCode).toBe(200);
    expect(res.body.plans.basic).toHaveProperty('label', 'Starter');
    expect(res.body.plans.premium).toHaveProperty('label', 'Growth');
    expect(res.body.plans.basic.price).toBe(499900);
  });
});

// GET /billing/status
describe('GET /billing/status', () => {
  test('returns subscription and org info when org exists', async () => {
    // Route calls .select(...).lean() — chain accordingly
    Organization.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          subscription: { plan: 'basic', status: 'active' },
          name: 'Test Corp',
          orgId: 'ORG-001'
        })
      })
    });

    const res = await request(makeApp())
      .get('/billing/status')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('subscription');
    expect(res.body.subscription.plan).toBe('basic');
    expect(res.body.org.orgId).toBe('ORG-001');
  });

  test('returns 404 when org not found', async () => {
    Organization.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    const res = await request(makeApp())
      .get('/billing/status')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

// POST /billing/subscribe
describe('POST /billing/subscribe', () => {
  function makeMockOrg(overrides = {}) {
    return {
      name: 'Test Corp',
      orgId: 'ORG-001',
      contact: { email: 'contact@test.com' },
      subscription: {
        razorpayCustomerId: 'cust_existing',
        ...(overrides.subscription || {})
      },
      save: jest.fn().mockResolvedValue(true),
      ...overrides
    };
  }

  test('creates subscription for valid basic plan', async () => {
    Organization.findOne.mockResolvedValue(makeMockOrg());

    const res = await request(makeApp())
      .post('/billing/subscribe')
      .set('Authorization', 'Bearer mock-token')
      .send({ plan: 'basic', seats: 10 });

    expect(res.statusCode).toBe(200);
    expect(res.body.subscriptionId).toBe('sub_test123');
    expect(res.body.plan).toBe('basic');
    expect(res.body.message).toMatch(/created/i);
  });

  test('returns 400 for invalid plan name', async () => {
    const res = await request(makeApp())
      .post('/billing/subscribe')
      .set('Authorization', 'Bearer mock-token')
      .send({ plan: 'gold' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid plan/i);
  });

  test('returns 400 when plan is missing from request body', async () => {
    const res = await request(makeApp())
      .post('/billing/subscribe')
      .set('Authorization', 'Bearer mock-token')
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid plan/i);
  });

  test('returns 404 when org not found', async () => {
    Organization.findOne.mockResolvedValue(null);

    const res = await request(makeApp())
      .post('/billing/subscribe')
      .set('Authorization', 'Bearer mock-token')
      .send({ plan: 'basic' });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

// DELETE /billing/cancel
describe('DELETE /billing/cancel', () => {
  test('cancels subscription and returns success message', async () => {
    const mockOrg = {
      orgId: 'ORG-001',
      subscription: { razorpaySubscriptionId: 'sub_existing123', status: 'active' },
      save: jest.fn().mockResolvedValue(true)
    };
    Organization.findOne.mockResolvedValue(mockOrg);

    const res = await request(makeApp())
      .delete('/billing/cancel')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/cancel/i);
  });

  test('handles org without subscriptionId gracefully (no Razorpay call)', async () => {
    const mockOrg = {
      orgId: 'ORG-001',
      subscription: { status: 'active' },
      save: jest.fn().mockResolvedValue(true)
    };
    Organization.findOne.mockResolvedValue(mockOrg);

    const res = await request(makeApp())
      .delete('/billing/cancel')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(200);
    expect(mockOrg.subscription.status).toBe('canceled');
  });

  test('returns 404 when org not found', async () => {
    Organization.findOne.mockResolvedValue(null);

    const res = await request(makeApp())
      .delete('/billing/cancel')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

// POST /billing/webhook
describe('POST /billing/webhook', () => {
  const WEBHOOK_SECRET = 'testsecret';

  function makeSignature(body) {
    return crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(body)
      .digest('hex');
  }

  test('accepts valid signature and returns received:true (no orgId, no DB call)', async () => {
    const eventBody = JSON.stringify({
      event: 'subscription.activated',
      payload: { subscription: { entity: { id: 'sub_123', notes: {} } } }
    });
    const sig = makeSignature(eventBody);

    const res = await request(makeRawApp())
      .post('/billing/webhook')
      .set('x-razorpay-signature', sig)
      .set('Content-Type', 'text/plain')
      .send(eventBody);

    expect(res.statusCode).toBe(200);
    expect(res.body.received).toBe(true);
  });

  test('rejects invalid signature with 400', async () => {
    const eventBody = JSON.stringify({ event: 'subscription.activated', payload: {} });

    const res = await request(makeRawApp())
      .post('/billing/webhook')
      .set('x-razorpay-signature', 'bad_sig_value')
      .set('Content-Type', 'text/plain')
      .send(eventBody);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid signature/i);
  });

  test('returns 400 for invalid JSON (with matching signature)', async () => {
    const rawBody = 'this is not json';
    const sig = makeSignature(rawBody);

    const res = await request(makeRawApp())
      .post('/billing/webhook')
      .set('x-razorpay-signature', sig)
      .set('Content-Type', 'text/plain')
      .send(rawBody);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid json/i);
  });

  test('processes subscription.activated and sets org status to active', async () => {
    const currentEnd = Math.floor(Date.now() / 1000) + 86400;
    const mockOrg = {
      subscription: { status: 'trialing' },
      save: jest.fn().mockResolvedValue(true)
    };
    Organization.findOne.mockResolvedValue(mockOrg);

    const eventBody = JSON.stringify({
      event: 'subscription.activated',
      payload: {
        subscription: {
          entity: {
            id: 'sub_abc',
            current_end: currentEnd,
            notes: { orgId: 'ORG-001' }
          }
        }
      }
    });
    const sig = makeSignature(eventBody);

    const res = await request(makeRawApp())
      .post('/billing/webhook')
      .set('x-razorpay-signature', sig)
      .set('Content-Type', 'text/plain')
      .send(eventBody);

    expect(res.statusCode).toBe(200);
    expect(res.body.received).toBe(true);
    expect(mockOrg.subscription.status).toBe('active');
    expect(mockOrg.save).toHaveBeenCalledTimes(1);
  });
});
