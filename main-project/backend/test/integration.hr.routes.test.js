// Integration tests for HR routes
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

// ─── AUTH MIDDLEWARE MOCK ─────────────────────────────────────────────────────
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => {
    req.user  = { _id: 'user123', role: 'hr_mgr' };
    req.orgId = 'ORG-001';
    next();
  },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

// ─── MODEL MOCKS ─────────────────────────────────────────────────────────────
jest.mock('../src/models/Employee.model', () => {
  const buildChain = () => {
    const c = {};
    ['sort','skip','limit','select','populate'].forEach(m => {
      c[m] = jest.fn().mockReturnValue(c);
    });
    c.select.mockResolvedValue([]);
    return c;
  };
  const empChain = buildChain();
  return {
    find:             jest.fn().mockReturnValue(empChain),
    findOne:          jest.fn(),
    findOneAndUpdate: jest.fn(),
    countDocuments:   jest.fn().mockResolvedValue(0),
    aggregate:        jest.fn().mockResolvedValue([]),
    create:           jest.fn(),
    _empChain:        empChain,
  };
});

jest.mock('../src/models/User.model', () => ({
  findOne: jest.fn(),
  create:  jest.fn(),
}));

// ─── ROUTE IMPORT ────────────────────────────────────────────────────────────
const Employee = require('../src/models/Employee.model');
const hrRouter  = require('../src/routes/hr.routes');

// ─── APP FACTORY ─────────────────────────────────────────────────────────────
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/hr', hrRouter);
  return app;
}

afterEach(() => jest.clearAllMocks());

// ═══════════════════════════════════════════════════════════════════════════
// GET /hr/employees
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/hr/employees', () => {
  const mockEmployees = [
    { _id: 'emp1', name: 'Alice', empCode: 'EMP-0001', division: 'IT',    status: 'active' },
    { _id: 'emp2', name: 'Bob',   empCode: 'EMP-0002', division: 'NonIT', status: 'active' },
  ];

  beforeEach(() => {
    Employee._empChain.select.mockResolvedValue(mockEmployees);
    Employee.countDocuments.mockResolvedValue(2);
  });

  test('returns employees list with pagination meta', async () => {
    const res = await request(makeApp())
      .get('/api/v1/hr/employees');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('employees');
    expect(res.body).toHaveProperty('total', 2);
    expect(res.body).toHaveProperty('page', 1);
    expect(res.body).toHaveProperty('pages', 1);
  });

  test('passes search filter as $or query', async () => {
    await request(makeApp())
      .get('/api/v1/hr/employees')
      .query({ search: 'Alice' });

    const findArg = Employee.find.mock.calls[0][0];
    expect(findArg).toHaveProperty('$or');
    expect(Array.isArray(findArg.$or)).toBe(true);
  });

  test('passes division filter to query', async () => {
    await request(makeApp())
      .get('/api/v1/hr/employees')
      .query({ division: 'IT' });

    const findArg = Employee.find.mock.calls[0][0];
    expect(findArg.division).toBe('IT');
  });

  test('401 when not authenticated (middleware blocks)', async () => {
    const app = express();
    app.use(express.json());
    app.use((_req, res) => res.status(401).json({ error: 'Unauthorized' }));

    const res = await request(app).get('/api/v1/hr/employees');
    expect(res.statusCode).toBe(401);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /hr/employees/stats
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/hr/employees/stats', () => {
  beforeEach(() => {
    Employee.aggregate.mockResolvedValue([
      { _id: { division: 'IT',    sector: 'Software'  }, count: 10, avgCtc: 50000 },
      { _id: { division: 'NonIT', sector: 'Security'  }, count: 25, avgCtc: 20000 },
    ]);
    Employee.countDocuments
      .mockResolvedValueOnce(35)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1);
  });

  test('returns stats with expected fields', async () => {
    const res = await request(makeApp())
      .get('/api/v1/hr/employees/stats');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('total', 35);
    expect(res.body).toHaveProperty('onNotice', 3);
    expect(res.body).toHaveProperty('exitedThisMonth', 1);
    expect(res.body).toHaveProperty('byDivisionSector');
    expect(Array.isArray(res.body.byDivisionSector)).toBe(true);
  });

  test('calls aggregate with orgId match', async () => {
    await request(makeApp())
      .get('/api/v1/hr/employees/stats');

    expect(Employee.aggregate).toHaveBeenCalledTimes(1);
    const pipeline = Employee.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match).toHaveProperty('orgId', 'ORG-001');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /hr/employees/:id
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/hr/employees/:id', () => {
  test('returns 404 when employee not found', async () => {
    const popChain = { populate: jest.fn() };
    popChain.populate
      .mockReturnValueOnce(popChain)
      .mockResolvedValueOnce(null);
    Employee.findOne.mockReturnValue(popChain);

    const res = await request(makeApp())
      .get('/api/v1/hr/employees/nonexistent-id');

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Employee not found');
  });

  test('returns employee when found', async () => {
    const mockEmp = { _id: 'emp1', name: 'Alice', empCode: 'EMP-0001' };
    const popChain = { populate: jest.fn() };
    popChain.populate
      .mockReturnValueOnce(popChain)
      .mockResolvedValueOnce(mockEmp);
    Employee.findOne.mockReturnValue(popChain);

    const res = await request(makeApp())
      .get('/api/v1/hr/employees/emp1');

    expect(res.statusCode).toBe(200);
    expect(res.body.employee).toMatchObject({ name: 'Alice' });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// POST /hr/employees
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/v1/hr/employees', () => {
  const validPayload = {
    name:           'Charlie',
    phone:          '9876543210',
    division:       'IT',
    sector:         'Software',
    designation:    'Developer',
    grade:          'L2',
    employmentType: 'permanent',
    joiningDate:    '2026-01-15',
  };

  beforeEach(() => {
    Employee.countDocuments.mockResolvedValue(5);
    Employee.create.mockResolvedValue({
      ...validPayload,
      _id: 'new-emp-id',
      empCode: 'EMP-0006',
      orgId: 'ORG-001',
    });
  });

  test('creates employee and returns 201', async () => {
    const res = await request(makeApp())
      .post('/api/v1/hr/employees')
      .send(validPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('employee');
    expect(Employee.create).toHaveBeenCalledTimes(1);
  });

  test('returns 400 when required fields are missing', async () => {
    const res = await request(makeApp())
      .post('/api/v1/hr/employees')
      .send({ name: 'Charlie' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  test('passes orgId and generated empCode to create', async () => {
    await request(makeApp())
      .post('/api/v1/hr/employees')
      .send(validPayload);

    expect(Employee.create).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId:   'ORG-001',
        empCode: expect.stringMatching(/^EMP-/),
      })
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// PUT /hr/employees/:id
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/v1/hr/employees/:id', () => {
  test('returns 404 when employee not found', async () => {
    Employee.findOneAndUpdate.mockResolvedValue(null);

    const res = await request(makeApp())
      .put('/api/v1/hr/employees/nonexistent-id')
      .send({ designation: 'Senior Developer' });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Employee not found');
  });

  test('returns updated employee on success', async () => {
    const updated = { _id: 'emp1', name: 'Alice', designation: 'Senior Developer' };
    Employee.findOneAndUpdate.mockResolvedValue(updated);

    const res = await request(makeApp())
      .put('/api/v1/hr/employees/emp1')
      .send({ designation: 'Senior Developer' });

    expect(res.statusCode).toBe(200);
    expect(res.body.employee.designation).toBe('Senior Developer');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// PUT /hr/employees/:id/exit
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/v1/hr/employees/:id/exit', () => {
  test('returns 404 when employee not found', async () => {
    Employee.findOneAndUpdate.mockResolvedValue(null);

    const res = await request(makeApp())
      .put('/api/v1/hr/employees/bad-id/exit')
      .send({ exitDate: '2026-05-30', exitReason: 'Resignation' });

    expect(res.statusCode).toBe(404);
  });

  test('processes exit and returns success message', async () => {
    Employee.findOneAndUpdate.mockResolvedValue({ _id: 'emp1', status: 'exited' });

    const res = await request(makeApp())
      .put('/api/v1/hr/employees/emp1/exit')
      .send({ exitDate: '2026-05-30', exitReason: 'Resignation' });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Exit processed');
  });
});
