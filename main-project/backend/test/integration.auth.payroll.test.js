process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');

// Mock User model before loading app
jest.mock('../src/models/User.model', () => ({ findOne: jest.fn() }));
const User = require('../src/models/User.model');

// Guard ESM modules (uuid) by mocking before app loads
jest.mock('uuid', () => ({ v4: () => 'mock-uuid' }));

const { app } = require('../src/app');

describe('Integration: Auth and Payroll (smoke)', () => {
  beforeAll(() => {
    // Ensure mocks are clean
    if (User.findOne.mockClear) User.findOne.mockClear();
  });

  test('POST /api/v1/auth/login - success (mocked User)', async () => {
    const mockUser = {
      _id: 'user123',
      name: 'Test Admin',
      email: 'admin@nkaizen.com',
      role: 'super_admin',
      sector: 'Both',
      division: 'Both',
      orgId: 'ORG-001',
      language: 'en',
      avatar: null,
      employeeId: 'emp-1',
      isActive: true,
      comparePassword: jest.fn().mockResolvedValue(true),
      refreshTokens: [],
      save: jest.fn().mockResolvedValue(true)
    };

    User.findOne.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin', password: 'anypassword', orgId: 'ORG-001' })
      .set('Accept', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body.user.email).toBe('admin@nkaizen.com');
  }, 10000);

  test('POST /api/v1/payroll/run - triggers payroll engine (mocked via DI)', async () => {
    jest.resetModules();

    console.log('TEST: before require createRouter');
    const { createRouter } = require('../src/routes/payroll.routes');
    console.log('TEST: after require createRouter');

    const mockAuth = {
      authenticate: (req, res, next) => { console.log('MOCKAUTH: authenticate'); req.user = { _id: 'user123', role: 'hr_mgr' }; req.orgId = 'ORG-001'; next(); },
      authorize: () => (req, res, next) => { console.log('MOCKAUTH: authorize middleware'); next(); },
      orgIsolation: (req, res, next) => { console.log('MOCKAUTH: orgIsolation'); next(); }
    };

    const mockEngine = {
      runPayroll: jest.fn().mockResolvedValue({ processed: 1, flagged: 0, errors: 0 }),
      getPayrollSummary: jest.fn()
    };

    const payrollRouter = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: {} });
    console.log('TEST: after createRouter');
    const express = require('express');
    const testApp = express();
    testApp.use(express.json());
    testApp.use('/api/v1/payroll', payrollRouter);

    console.log('TEST: before request');
    const res = await request(testApp)
      .post('/api/v1/payroll/run')
      .send({ month: '2026-05-01' })
      .set('Accept', 'application/json');
    console.log('TEST: after request');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message', 'Payroll run complete');
    expect(res.body.result).toMatchObject({ processed: 1 });
  }, 20000);
});

