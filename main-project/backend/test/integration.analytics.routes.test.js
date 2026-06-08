// Integration tests for Analytics/BI routes — overview, trends, cost analysis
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

jest.mock('../src/services/analyticsService', () => ({
  getAttritionRisk: jest.fn().mockResolvedValue([]),
  getPayrollAnomalies: jest.fn().mockResolvedValue([]),
  getOverview: jest.fn().mockResolvedValue({ totalEmployees: 10, activeEmployees: 9, onNotice: 1, sites: 4, attritionRiskCount: 2, attritionRatePct: 22 }),
  getWorkforceTrends: jest.fn().mockResolvedValue([
    { month: 'Jan 26', headcount: 8, joiners: 2, exits: 0 },
    { month: 'Feb 26', headcount: 9, joiners: 1, exits: 0 }
  ]),
  getCostAnalysis: jest.fn().mockResolvedValue({ month: '2026-05', totalGross: 500000, totalNet: 460000, employees: 9, bySector: [{ sector: 'Security', cost: 300000 }], byDivision: [{ division: 'NonIT', cost: 500000 }] }),
}));

const analyticsRoutes = require('../src/routes/analytics.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/analytics', analyticsRoutes);
  return app;
}

describe('Analytics/BI routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('GET /analytics/overview returns BI KPIs', async () => {
    const res = await request(makeApp()).get('/api/v1/analytics/overview');
    expect(res.statusCode).toBe(200);
    expect(res.body.overview.totalEmployees).toBe(10);
    expect(res.body.overview.attritionRatePct).toBe(22);
  });

  test('GET /analytics/workforce-trends returns monthly trend', async () => {
    const res = await request(makeApp()).get('/api/v1/analytics/workforce-trends?months=6');
    expect(res.statusCode).toBe(200);
    expect(res.body.trend).toHaveLength(2);
    expect(res.body.trend[0]).toHaveProperty('headcount');
    expect(res.body.trend[0]).toHaveProperty('joiners');
  });

  test('GET /analytics/cost-analysis returns cost split', async () => {
    const res = await request(makeApp()).get('/api/v1/analytics/cost-analysis?month=2026-05');
    expect(res.statusCode).toBe(200);
    expect(res.body.analysis.totalGross).toBe(500000);
    expect(res.body.analysis.bySector[0].sector).toBe('Security');
  });

  test('GET /analytics/attrition-risk still works', async () => {
    const res = await request(makeApp()).get('/api/v1/analytics/attrition-risk');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('count');
  });
});
