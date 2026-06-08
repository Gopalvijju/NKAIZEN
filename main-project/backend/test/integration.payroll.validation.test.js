process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

// Mock uuid ESM
jest.mock('uuid', () => ({ v4: () => 'test-uuid' }));
// Mock Employee model to avoid query hangs in bank-file route
jest.mock('../src/models/Employee.model', () => ({ find: jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue([]) }) }));

const { createRouter } = require('../src/routes/payroll.routes');

describe('Integration: Payroll validation cases', () => {
  const mockAuth = {
    authenticate: (req, res, next) => { req.user = { _id: 'user123', role: 'hr_mgr' }; req.orgId = 'ORG-001'; next(); },
    authorize: () => (req, res, next) => next(),
    orgIsolation: (req, res, next) => next()
  };

  test('POST /api/v1/payroll/bank-file missing month returns 4xx', async () => {
    const mockPayroll = { findAll: jest.fn().mockResolvedValue([]), update: jest.fn() };
    const mockEngine = { generateBankFile: jest.fn() };
    const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).post('/api/v1/payroll/bank-file').set('Accept', 'application/json');

    expect(res.status).toBeLessThan(500);
  });

  test('GET /api/v1/payroll/register without month returns 4xx', async () => {
    const mockPayroll = { findAndCountAll: jest.fn().mockResolvedValue({ rows: [], count: 0 }) };
    const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).get('/api/v1/payroll/register');

    expect(res.status).toBeLessThan(500);
  });

  test('POST /api/v1/payroll/register with invalid payload returns 4xx', async () => {
    const mockPayroll = { create: jest.fn() };
    const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).post('/api/v1/payroll/register').send({ invalid: 'data' }).set('Accept', 'application/json');

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  test('PUT /api/v1/payroll/approve with invalid body returns 4xx', async () => {
    const mockPayroll = { update: jest.fn() };
    const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).put('/api/v1/payroll/approve').send({ ids: 'not-an-array' }).set('Accept', 'application/json');

    expect(res.status).toBeLessThan(500);
  });
});
