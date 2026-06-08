process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';
process.env.RAZORPAYX_WEBHOOK_SECRET = 'webhook-secret';

const request = require('supertest');
const express = require('express');

jest.mock('../src/models/User.model', () => ({ findOne: jest.fn() }));
jest.mock('uuid', () => ({ v4: () => 'mock-uuid' }));
jest.mock('../src/services/razorpayxService', () => ({
  verifyWebhookSignature: jest.fn(),
  getClient: jest.fn(),
  ensureFundAccount: jest.fn(),
  createPayout: jest.fn()
}));

const razorpayxService = require('../src/services/razorpayxService');
const { createRouter } = require('../src/routes/payroll.routes');

const mockAuth = {
  authenticate: (req, res, next) => {
    req.user = { _id: 'user123', role: 'super_admin' };
    req.orgId = 'ORG-001';
    next();
  },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next()
};

const mockPayrollRegister = {
  findAll: jest.fn().mockResolvedValue([]),
  findAndCountAll: jest.fn().mockResolvedValue({ rows: [], count: 0 }),
  update: jest.fn().mockResolvedValue([1])
};

function buildApp() {
  const testApp = express();
  // Do NOT add global express.json() — the webhook route uses express.raw() inline
  // and the other routes need json. Mount json only for non-webhook routes via a helper.
  testApp.use((req, res, next) => {
    if (req.path === '/api/v1/payroll/disburse/webhook') return next();
    express.json()(req, res, next);
  });
  const payrollRouter = createRouter({ auth: mockAuth, PayrollRegister: mockPayrollRegister });
  testApp.use('/api/v1/payroll', payrollRouter);
  return testApp;
}

describe('Integration: POST /api/v1/payroll/disburse/webhook', () => {
  let testApp;

  beforeAll(() => {
    testApp = buildApp();
  });

  beforeEach(() => jest.clearAllMocks());

  test('400 when X-Razorpay-Signature header is missing', async () => {
    razorpayxService.verifyWebhookSignature.mockImplementation(() => {
      throw new Error('Invalid webhook signature');
    });
    const payload = JSON.stringify({ event: 'payout.processed', payload: {} });
    const res = await request(testApp)
      .post('/api/v1/payroll/disburse/webhook')
      .set('Content-Type', 'application/json')
      .send(payload);
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error', 'Invalid webhook signature');
  });

  test('400 when X-Razorpay-Signature is invalid', async () => {
    razorpayxService.verifyWebhookSignature.mockImplementation(() => {
      throw new Error('Invalid webhook signature');
    });
    const payload = JSON.stringify({ event: 'payout.processed', payload: {} });
    const res = await request(testApp)
      .post('/api/v1/payroll/disburse/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad-sig')
      .send(payload);
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error', 'Invalid webhook signature');
  });

  test('200 when signature is valid — returns received: true', async () => {
    razorpayxService.verifyWebhookSignature.mockReturnValue(undefined);
    const payoutId = 'pout_test_001';
    const payload = JSON.stringify({
      event: 'payout.processed',
      payload: { payout: { entity: { id: payoutId } } }
    });
    const res = await request(testApp)
      .post('/api/v1/payroll/disburse/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'valid-sig')
      .send(payload);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('received', true);
    expect(mockPayrollRegister.update).toHaveBeenCalledWith(
      { disbursementStatus: 'paid' },
      { where: { razorpayPayoutId: payoutId } }
    );
    // Verify that signature verification was called BEFORE DB update
    expect(razorpayxService.verifyWebhookSignature).toHaveBeenCalled();
    const sigCallOrder = razorpayxService.verifyWebhookSignature.mock.invocationCallOrder[0];
    const updateCallOrder = mockPayrollRegister.update.mock.invocationCallOrder[0];
    expect(sigCallOrder).toBeLessThan(updateCallOrder);
  });
});
