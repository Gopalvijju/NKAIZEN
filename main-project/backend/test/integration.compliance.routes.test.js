// Integration tests for Compliance routes — auto-calendar, challan, filings status
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => { req.user = { _id: 'u1', role: 'super_admin' }; req.orgId = 'ORG-001'; next(); },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

jest.mock('../src/database/postgres.models', () => ({
  ComplianceFiling: {
    findAll: jest.fn().mockResolvedValue([
      { toJSON: () => ({ id: 'f1', type: 'PF', dueDate: '2026-01-15', status: 'filed', filedDate: '2026-01-14' }) },
      { toJSON: () => ({ id: 'f2', type: 'ESI', dueDate: '2026-12-15', status: 'pending' }) },  // future = pending
      { toJSON: () => ({ id: 'f3', type: 'TDS', dueDate: '2020-01-07', status: 'pending' }) }  // long past = overdue
    ]),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  }
}));

jest.mock('../src/services/complianceService', () => ({}), { virtual: true });
jest.mock('../src/services/payrollEngine', () => ({
  getPayrollSummary: jest.fn().mockResolvedValue({ totals: { pfEmployee: 15000, pfEmployer: 15000, pfTotal: 30000, esiEmployee: 2000, esiEmployer: 5000 } })
}));

const complianceRoutes = require('../src/routes/compliance.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/compliance', complianceRoutes);
  return app;
}

describe('Compliance routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('GET /compliance/calendar/auto generates statutory due dates', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/calendar/auto?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.body.month).toBe('2026-05');
    const pf = res.body.items.find(i => i.category === 'PF');
    expect(pf).toBeDefined();
    expect(pf.dueDate).toBe('2026-06-15');  // PF for May is due 15 Jun
    expect(['overdue', 'due_soon', 'upcoming']).toContain(pf.status);
  });

  test('GET /compliance/calendar/auto includes LWF in June (half-yearly)', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/calendar/auto?month=2026-06');
    expect(res.statusCode).toBe(200);
    expect(res.body.items.some(i => i.category === 'LWF')).toBe(true);
  });

  test('GET /compliance/challan/pf-ecr returns printable HTML with amounts', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/challan/pf-ecr?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Electronic Challan');
    expect(res.text).toContain('30,000');  // pfTotal
  });

  test('GET /compliance/challan/unknown returns 400', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/challan/foo');
    expect(res.statusCode).toBe(400);
  });

  test('GET /compliance/filings/status derives filed/overdue/pending', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/filings/status?year=2026');
    expect(res.statusCode).toBe(200);
    expect(res.body.summary.filed).toBe(1);
    expect(res.body.summary.overdue).toBe(1);   // f3 due 2025 = past
    expect(res.body.summary.pending).toBe(1);
  });

  test('GET /compliance/challan/esi returns ESI challan', async () => {
    const res = await request(makeApp()).get('/api/v1/compliance/challan/esi?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('ESI Contribution Challan');
  });
});
