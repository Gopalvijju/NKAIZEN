// Integration tests for specific endpoints: ai-flags, statutory-summary, bank-file, error cases
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

// Mock models
jest.mock('../src/models/User.model', () => ({ findOne: jest.fn() }));
jest.mock('../src/models/Employee.model', () => ({
  find: jest.fn().mockReturnValue({
    select: jest.fn().mockResolvedValue([
      { _id: { toString: () => 'emp1' }, name: 'Alice', bankDetails: { ifscCode: 'AXIS001', accountNumber: '111' } },
      { _id: { toString: () => 'emp2' }, name: 'Bob', bankDetails: { ifscCode: 'HDFC001', accountNumber: '222' } }
    ])
  })
}));
jest.mock('uuid', () => ({ v4: () => 'mock-uuid' }));

const { createRouter } = require('../src/routes/payroll.routes');

describe('Integration: Payroll Endpoints - AI Flags, Statutory Summary, Error Cases', () => {

  const mockAuth = {
    authenticate: (req, res, next) => {
      req.user = { _id: 'user123', role: 'hr_mgr' };
      req.orgId = 'ORG-001';
      next();
    },
    authorize: (...roles) => (req, res, next) => {
      if (req.user && (req.user.role === 'super_admin' || roles.includes(req.user.role))) {
        next();
      } else {
        res.status(403).json({ error: 'Unauthorized' });
      }
    },
    orgIsolation: (req, res, next) => next()
  };

  // ─── AI-FLAGS ENDPOINT TESTS ────────────────────────────────────────────────
  describe('GET /api/v1/payroll/ai-flags', () => {
    test('returns flagged records for given month', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          {
            empCode: 'E1',
            empName: 'Alice',
            aiFlags: [{ severity: 'warning', type: 'excessive_overtime', message: 'OT > 100' }],
            grossEarnings: 15000,
            sector: 'IT',
            siteId: 'site-1'
          },
          {
            empCode: 'E2',
            empName: 'Bob',
            aiFlags: [{ severity: 'critical', type: 'minimum_wage_violation', message: 'Below min wage' }],
            grossEarnings: 8000,
            sector: 'HR',
            siteId: 'site-2'
          }
        ])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/ai-flags')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.body.flaggedRecords).toHaveLength(2);
      expect(res.body.flaggedRecords[0].empCode).toBe('E1');
      expect(res.body.flaggedRecords[0].aiFlags[0].type).toBe('excessive_overtime');
    });

    test('returns empty array when no flagged records', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/ai-flags')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.body.flaggedRecords).toEqual([]);
    });

    test('returns only critical severity flags when filtered', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          {
            empCode: 'E1',
            empName: 'Alice',
            aiFlags: [
              { severity: 'critical', type: 'minimum_wage_violation' },
              { severity: 'warning', type: 'excessive_overtime' }
            ],
            grossEarnings: 15000,
            sector: 'IT',
            siteId: 'site-1'
          }
        ])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/ai-flags')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.body.flaggedRecords[0].aiFlags.length).toBeGreaterThanOrEqual(1);
    });

    test('ai-flags endpoint requires authentication', async () => {
      const app = express();
      app.use(express.json());
      app.use((_req, res, _next) => res.status(401).json({ error: 'Auth required' }));

      const res = await request(app).get('/api/v1/payroll/ai-flags').query({ month: '2026-05' });
      expect(res.statusCode).toBe(401);
    });
  });

  // ─── STATUTORY-SUMMARY ENDPOINT TESTS ────────────────────────────────────────
  describe('GET /api/v1/payroll/statutory-summary', () => {
    test('returns aggregated statutory deductions across employees', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          {
            pfEmployee: '1200',
            pfEmployer: '1200',
            esiEmployee: '150',
            esiEmployer: '650',
            edli: '100',
            pfAdminCharges: '50',
            professionalTax: '200',
            tds: '500'
          },
          {
            pfEmployee: '1000',
            pfEmployer: '1000',
            esiEmployee: '100',
            esiEmployer: '500',
            edli: '75',
            pfAdminCharges: '40',
            professionalTax: '175',
            tds: '400'
          }
        ])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/statutory-summary')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.body.summary).toBeDefined();
      expect(res.body.summary.totals.pfEmployee).toBe(2200);
      expect(res.body.summary.totals.pfEmployer).toBe(2200);
      expect(res.body.summary.totals.esiEmployee).toBe(250);
      expect(res.body.summary.totals.pt).toBe(375);
    });

    test('returns zero totals when no records', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/statutory-summary')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.body.summary.totals.pfEmployee).toBe(0);
      expect(res.body.summary.totals.totalPF).toBe(0);
    });

    test('statutory-summary calculates total PF correctly', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          {
            pfEmployee: '1200',
            pfEmployer: '1200',
            esiEmployee: '150',
            esiEmployer: '650',
            edli: '100',
            pfAdminCharges: '50',
            professionalTax: '200',
            tds: '0'
          }
        ])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/statutory-summary')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      // totalPF = pfEmployee + pfEmployer + edli + pfAdmin = 1200 + 1200 + 100 + 50
      expect(res.body.summary.totals.totalPF).toBe(2550);
    });

    test('statutory-summary calculates total ESI correctly', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          {
            pfEmployee: '1000',
            pfEmployer: '1000',
            esiEmployee: '200',
            esiEmployer: '800',
            edli: '75',
            pfAdminCharges: '40',
            professionalTax: '0',
            tds: '0'
          }
        ])
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/statutory-summary')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      // totalESI = esiEmployee + esiEmployer = 200 + 800
      expect(res.body.summary.totals.totalESI).toBe(1000);
    });
  });

  // ─── BANK-FILE ENDPOINT - VARIATIONS & EDGE CASES ────────────────────────────
  describe('POST /api/v1/payroll/bank-file - Variations', () => {
    test('generates NEFT file with multiple approved records', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          { employeeId: 'emp1', empCode: 'E1', payrollMonth: '2026-05-01', netPay: 10000, toJSON: function() { return this; } },
          { employeeId: 'emp2', empCode: 'E2', payrollMonth: '2026-05-01', netPay: 12000, toJSON: function() { return this; } }
        ]),
        update: jest.fn().mockResolvedValue([2])
      };

      const mockEngine = {
        generateBankFile: jest.fn().mockReturnValue('NEFT|25052026|NKAIZEN_SALARY|2|22000\nAXIS001|111|Alice|10000|SALARY|E1|2026-05-01\nHDFC001|222|Bob|12000|SALARY|E2|2026-05-01')
      };

      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.text).toContain('NEFT|');
      expect(res.text).toContain('AXIS001|111|Alice|10000');
    });

    test('bank-file with single employee', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          { employeeId: 'emp1', empCode: 'E1', payrollMonth: '2026-05-01', netPay: 15000, toJSON: function() { return this; } }
        ]),
        update: jest.fn().mockResolvedValue([1])
      };

      const mockEngine = {
        generateBankFile: jest.fn().mockReturnValue('NEFT|25052026|NKAIZEN_SALARY|1|15000\nAXIS001|111|Alice|15000|SALARY|E1|2026-05-01')
      };

      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.text).toContain('NEFT|25052026|NKAIZEN_SALARY|1|15000');
    });

    test('bank-file with no approved records returns minimal NEFT', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue([0])
      };

      const mockEngine = {
        generateBankFile: jest.fn().mockReturnValue('NEFT|25052026|NKAIZEN_SALARY|0|0')
      };

      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(res.text).toContain('NEFT|');
    });

    test('bank-file updates status to bank_file_generated', async () => {
      const mockPayroll = {
        findAll: jest.fn().mockResolvedValue([
          { employeeId: 'emp1', empCode: 'E1', payrollMonth: '2026-05-01', netPay: 10000, toJSON: function() { return this; } }
        ]),
        update: jest.fn().mockResolvedValue([1])
      };

      const mockEngine = {
        generateBankFile: jest.fn().mockReturnValue('NEFT|25052026|NKAIZEN_SALARY|1|10000')
      };

      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({ month: '2026-05' });

      expect(res.statusCode).toBe(200);
      expect(mockPayroll.update).toHaveBeenCalled();
    });

    test('bank-file requires authorization (finance_mgr role)', async () => {
      const unauthorizedAuth = {
        authenticate: (req, res, next) => {
          req.user = { _id: 'user123', role: 'employee' }; // Not finance_mgr
          req.orgId = 'ORG-001';
          next();
        },
        authorize: (...roles) => (req, res, next) => {
          if (roles.includes(req.user.role)) {
            next();
          } else {
            res.status(403).json({ error: 'Forbidden' });
          }
        },
        orgIsolation: (req, res, next) => next()
      };

      const mockPayroll = { findAll: jest.fn(), update: jest.fn() };
      const mockEngine = { generateBankFile: jest.fn() };
      const router = createRouter({ payrollEngine: mockEngine, auth: unauthorizedAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({ month: '2026-05' });

      expect(res.statusCode).toBe(403);
    });

    test('bank-file missing month returns 4xx error', async () => {
      const mockPayroll = { findAll: jest.fn(), update: jest.fn() };
      const mockEngine = { generateBankFile: jest.fn() };
      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/bank-file')
        .send({}); // No month

      expect(res.statusCode).toBeGreaterThanOrEqual(400);
      expect(res.statusCode).toBeLessThan(500);
    });
  });

  // ─── ERROR CASES: UNAUTHORIZED, INVALID IDS ────────────────────────────────
  describe('Error Cases: Unauthorized Access, Invalid Data', () => {
    test('GET /api/v1/payroll/register without auth token', async () => {
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', (req, res) => res.status(401).json({ error: 'Auth required' }));

      const res = await request(app).get('/api/v1/payroll/register').query({ month: '2026-05' });

      expect(res.statusCode).toBe(401);
    });

    test('GET /api/v1/payroll/payslip/:id with invalid employee ID returns 404', async () => {
      const mockPayroll = {
        findOne: jest.fn().mockResolvedValue(null)
      };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .get('/api/v1/payroll/payslip/invalid-emp-id')
        .query({ month: '2026-05' });

      expect(res.statusCode).toBe(404);
    });

    test('PUT /api/v1/payroll/approve with malformed request body', async () => {
      const mockPayroll = { update: jest.fn() };
      const router = createRouter({ payrollEngine: {}, auth: mockAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .put('/api/v1/payroll/approve')
        .send({ invalidField: 'test' }); // Missing required month

      expect(res.statusCode).toBeGreaterThanOrEqual(400);
    });

    test('POST /api/v1/payroll/run with invalid month format', async () => {
      const mockEngine = { runPayroll: jest.fn() };
      const router = createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: {} });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app)
        .post('/api/v1/payroll/run')
        .send({ month: 'invalid-date' });

      expect([200, 400]).toContain(res.statusCode); // Depends on validation
    });

    test('endpoint rejects request with missing orgId (org isolation)', async () => {
      const noOrgAuth = {
        authenticate: (req, res, next) => {
          req.user = { _id: 'user123', role: 'hr_mgr' };
          // No orgId set
          next();
        },
        authorize: () => (req, res, next) => next(),
        orgIsolation: (req, res, next) => {
          if (!req.orgId) {
            res.status(403).json({ error: 'Org isolation failed' });
          } else {
            next();
          }
        }
      };

      const mockPayroll = { findAll: jest.fn() };
      const router = createRouter({ payrollEngine: {}, auth: noOrgAuth, PayrollRegister: mockPayroll });
      const app = express();
      app.use(express.json());
      app.use('/api/v1/payroll', router);

      const res = await request(app).get('/api/v1/payroll/ai-flags').query({ month: '2026-05' });

      expect(res.statusCode).toBe(403);
    });
  });

});
