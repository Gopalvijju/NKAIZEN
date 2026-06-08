// Integration tests for Reports routes (new report types + CSV export)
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

jest.mock('../src/models/Employee.model', () => {
  const chain = {};
  ['select', 'lean'].forEach(m => { chain[m] = jest.fn().mockReturnValue(chain); });
  chain.lean.mockResolvedValue([
    { _id: 'e1', empCode: 'EMP-0001', name: 'Ramesh', division: 'NonIT', sector: 'Security', designation: 'Guard', status: 'active' },
    { _id: 'e2', empCode: 'EMP-0002', name: 'Suresh', division: 'NonIT', sector: 'Facility', designation: 'Cleaner', status: 'active' }
  ]);
  return {
    find: jest.fn().mockReturnValue(chain),
    countDocuments: jest.fn().mockResolvedValue(2),
    aggregate: jest.fn().mockResolvedValue([{ _id: 'NonIT', count: 2 }]),
  };
});

jest.mock('../src/models/Project.model', () => {
  const chain = {};
  ['select', 'lean'].forEach(m => { chain[m] = jest.fn().mockReturnValue(chain); });
  chain.lean.mockResolvedValue([{ _id: 'p1', code: 'PRJ-001', name: 'Oberoi', clientName: 'Oberoi', status: 'active' }]);
  return { find: jest.fn().mockReturnValue(chain) };
});

jest.mock('../src/models/Lead.model', () => {
  const chain = {};
  ['select', 'lean'].forEach(m => { chain[m] = jest.fn().mockReturnValue(chain); });
  chain.lean.mockResolvedValue([{ companyName: 'Phoenix', stage: 'proposal_submitted', estimatedValue: 100000, status: 'active' }]);
  return { find: jest.fn().mockReturnValue(chain) };
});

jest.mock('../src/models/Attendance.model', () => {
  const chain = {};
  ['lean'].forEach(m => { chain[m] = jest.fn().mockReturnValue(chain); });
  chain.lean.mockResolvedValue([
    { employeeId: 'e1', status: 'present', overtimeHours: 2 },
    { employeeId: 'e1', status: 'present', overtimeHours: 0 },
    { employeeId: 'e2', status: 'absent', overtimeHours: 0 }
  ]);
  return { find: jest.fn().mockReturnValue(chain) };
});

const reportRoutes = require('../src/routes/report.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/reports', reportRoutes);
  return app;
}

describe('Reports routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('GET /reports/employee returns aggregate report', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/employee');
    expect(res.statusCode).toBe(200);
    expect(res.body.report.total).toBe(2);
  });

  test('GET /reports/headcount returns active headcount breakdown', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/headcount');
    expect(res.statusCode).toBe(200);
    expect(res.body.report.total).toBe(2);
    expect(Array.isArray(res.body.report.byDivision)).toBe(true);
  });

  test('GET /reports/attendance-summary aggregates present/absent/OT per employee', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/attendance-summary?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.body.report.month).toBe('2026-05');
    const ramesh = res.body.report.rows.find(r => r.empCode === 'EMP-0001');
    expect(ramesh.present).toBe(2);
    expect(ramesh.overtimeHours).toBe(2);
    const suresh = res.body.report.rows.find(r => r.empCode === 'EMP-0002');
    expect(suresh.absent).toBe(1);
  });

  test('GET /reports/employee/export returns CSV', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/employee/export?format=csv');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
    expect(res.text).toContain('Emp Code');
    expect(res.text).toContain('EMP-0001');
  });

  test('GET /reports/attendance/export returns CSV with present/absent', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/attendance/export?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text).toContain('Present Days');
  });

  test('GET /reports/unknown/export returns 400', async () => {
    const res = await request(makeApp()).get('/api/v1/reports/unknown/export');
    expect(res.statusCode).toBe(400);
  });
});
