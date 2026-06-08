process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

// Basic mocks
jest.mock('../src/models/User.model', () => ({ findOne: jest.fn() }));
jest.mock('uuid', () => ({ v4: () => 'mock-uuid' }));

const { createRouter } = require('../src/routes/payroll.routes');

describe('Integration: Payroll additional endpoints', () => {
  const mockAuth = {
    authenticate: (req, res, next) => { req.user = { _id: 'user123', role: 'hr_mgr' }; req.orgId = 'ORG-001'; next(); },
    authorize: () => (req, res, next) => next(),
    orgIsolation: (req, res, next) => next()
  };

  test('GET /api/v1/payroll/register returns records and pagination', async () => {
    const mockPayroll = {
      findAndCountAll: jest.fn().mockResolvedValue({ rows: [{ empCode: 'E1', empName: 'Alice' }], count: 1 })
    };

    const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);

    const res = await request(app).get('/api/v1/payroll/register').query({ month: '2026-05', page: 1, limit: 10 });
    expect(res.statusCode).toBe(200);
    expect(res.body.records).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  test('GET /api/v1/payroll/payslip/:employeeId returns payslip when present', async () => {
    const sampleRecord = { empCode: 'E1', empName: 'Alice', payrollMonth: '2026-05-01', toJSON: () => ({ empCode: 'E1', empName: 'Alice' }) };
    const mockPayroll = { findOne: jest.fn().mockResolvedValue(sampleRecord) };
    const router = createRouter({ payrollEngine: { generatePayslip: (r) => ({ payslipFor: r.empName }) }, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).get('/api/v1/payroll/payslip/mock-employee-id').query({ month: '2026-05' });

    expect(res.statusCode).toBe(200);
    expect(res.body.payslip).toBeDefined();
  });

  test('PUT /api/v1/payroll/approve approves records and returns count', async () => {
    const mockPayroll = { update: jest.fn().mockResolvedValue([5]) };
    const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);
    const res = await request(app).put('/api/v1/payroll/approve').send({ month: '2026-05' });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/records approved/);
  });

  test('POST /api/v1/payroll/bank-file generates bank file and returns text', async () => {
    // Mock Employee model used inside the route (return query-like object with .select)
    jest.mock('../src/models/Employee.model', () => ({ find: jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue([{ bankDetails: { acc: '123' }, name: 'Alice' }]) }) }));

    const mockPayroll = {
      findAll: jest.fn().mockResolvedValue([{ employeeId: 'emp-1', toJSON: () => ({ employeeId: 'emp-1', netPay: 1000 }) }]),
      update: jest.fn().mockResolvedValue([1])
    };

    const mockEngine = { generateBankFile: jest.fn().mockReturnValue('NEFT_FILE_CONTENT') };
    const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });

    const app = express(); app.use(express.json()); app.use('/api/v1/payroll', router);

    const res = await request(app).post('/api/v1/payroll/bank-file').send({ month: '2026-05' });

    expect(res.statusCode).toBe(200);
    expect(res.text).toBe('NEFT_FILE_CONTENT');
  });
});
