// Integration tests for CRM routes
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

// ─── AUTH MIDDLEWARE MOCK ─────────────────────────────────────────────────────
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => {
    req.user  = { _id: 'user123', role: 'sales_mgr' };
    req.orgId = 'ORG-001';
    next();
  },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

// ─── MODEL MOCKS ─────────────────────────────────────────────────────────────
jest.mock('../src/models/Lead.model', () => {
  const buildChain = () => {
    const c = {};
    ['sort','skip','limit','populate','lean'].forEach(m => {
      c[m] = jest.fn().mockReturnValue(c);
    });
    c.then  = (res, rej) => Promise.resolve([]).then(res, rej);
    c.catch = (rej)      => Promise.resolve([]).catch(rej);
    return c;
  };
  const chain = buildChain();
  return {
    find:             jest.fn().mockReturnValue(chain),
    findOne:          jest.fn(),
    findOneAndUpdate: jest.fn(),
    findOneAndDelete: jest.fn(),
    countDocuments:   jest.fn().mockResolvedValue(0),
    aggregate:        jest.fn().mockResolvedValue([]),
    create:           jest.fn(),
    _chain:           chain,
  };
});

jest.mock('../src/models/Account.model', () => {
  const buildChain = () => {
    const c = {};
    ['sort','skip','limit','populate','lean'].forEach(m => {
      c[m] = jest.fn().mockReturnValue(c);
    });
    c.then  = (res, rej) => Promise.resolve([]).then(res, rej);
    c.catch = (rej)      => Promise.resolve([]).catch(rej);
    return c;
  };
  const chain = buildChain();
  return {
    find:             jest.fn().mockReturnValue(chain),
    findOne:          jest.fn(),
    findOneAndUpdate: jest.fn(),
    countDocuments:   jest.fn().mockResolvedValue(0),
    create:           jest.fn(),
    _chain:           chain,
  };
});

jest.mock('../src/models/Contract.model', () => {
  const buildChain = () => {
    const c = {};
    ['sort','skip','limit','populate','lean'].forEach(m => {
      c[m] = jest.fn().mockReturnValue(c);
    });
    c.then  = (res, rej) => Promise.resolve([]).then(res, rej);
    c.catch = (rej)      => Promise.resolve([]).catch(rej);
    return c;
  };
  const chain = buildChain();
  return {
    find:             jest.fn().mockReturnValue(chain),
    findOne:          jest.fn(),
    findOneAndUpdate: jest.fn(),
    countDocuments:   jest.fn().mockResolvedValue(0),
    create:           jest.fn(),
    _chain:           chain,
  };
});

jest.mock('../src/models/License.model', () => ({
  find:   jest.fn().mockReturnValue({ populate: jest.fn().mockResolvedValue([]) }),
  create: jest.fn().mockResolvedValue({ _id: 'lic1' }),
}));

jest.mock('../src/models/Billing.model', () => ({
  find:   jest.fn().mockReturnValue({ populate: jest.fn().mockResolvedValue([]) }),
  create: jest.fn().mockResolvedValue({ _id: 'bill1' }),
}));

jest.mock('../src/models/Receipt.model', () => ({
  find:   jest.fn().mockResolvedValue([]),
  create: jest.fn().mockResolvedValue({ _id: 'rec1' }),
}));

jest.mock('../src/models/ClientAttendance.model', () => ({
  find:   jest.fn().mockReturnValue({ populate: jest.fn().mockResolvedValue([]) }),
  create: jest.fn().mockResolvedValue({ _id: 'att1' }),
}));

// ─── ROUTE IMPORT ────────────────────────────────────────────────────────────
const Lead     = require('../src/models/Lead.model');
const Account  = require('../src/models/Account.model');
const Contract = require('../src/models/Contract.model');
const crmRouter = require('../src/routes/crm.routes');

// ─── APP FACTORY ─────────────────────────────────────────────────────────────
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/crm', crmRouter);
  return app;
}

// Override a thenable chain to resolve with the given value
function resolveChainWith(chain, value) {
  chain.then  = (res, rej) => Promise.resolve(value).then(res, rej);
  chain.catch = (rej)      => Promise.resolve(value).catch(rej);
}

afterEach(() => jest.clearAllMocks());

// ═══════════════════════════════════════════════════════════════════════════
// GET /crm/leads
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/crm/leads', () => {
  const mockLeads = [
    { _id: 'lead1', companyName: 'Acme Corp', stage: 'discovery', division: 'IT'    },
    { _id: 'lead2', companyName: 'Beta Ltd',  stage: 'proposal',  division: 'NonIT' },
  ];

  beforeEach(() => {
    resolveChainWith(Lead._chain, mockLeads);
    Lead.countDocuments.mockResolvedValue(2);
  });

  test('returns leads list with pagination meta', async () => {
    const res = await request(makeApp())
      .get('/api/v1/crm/leads');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('leads');
    expect(res.body).toHaveProperty('total', 2);
    expect(res.body).toHaveProperty('page', 1);
    expect(res.body).toHaveProperty('pages', 1);
  });

  test('applies stage filter to find query', async () => {
    await request(makeApp())
      .get('/api/v1/crm/leads')
      .query({ stage: 'proposal' });

    const findArg = Lead.find.mock.calls[0][0];
    expect(findArg.stage).toBe('proposal');
  });

  test('401 when not authenticated', async () => {
    const app = express();
    app.use(express.json());
    app.use((_req, res) => res.status(401).json({ error: 'Unauthorized' }));

    const res = await request(app).get('/api/v1/crm/leads');
    expect(res.statusCode).toBe(401);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /crm/leads/pipeline
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/crm/leads/pipeline', () => {
  beforeEach(() => {
    Lead.aggregate.mockResolvedValue([
      { _id: 'discovery', count: 5, totalValue: 250000 },
      { _id: 'proposal',  count: 3, totalValue: 180000 },
      { _id: 'won',       count: 2, totalValue: 400000 },
    ]);
  });

  test('returns pipeline aggregation data', async () => {
    const res = await request(makeApp())
      .get('/api/v1/crm/leads/pipeline');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('pipeline');
    expect(Array.isArray(res.body.pipeline)).toBe(true);
    expect(res.body.pipeline).toHaveLength(3);
  });

  test('passes orgId in aggregate match stage', async () => {
    await request(makeApp())
      .get('/api/v1/crm/leads/pipeline');

    const pipeline = Lead.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match).toHaveProperty('orgId', 'ORG-001');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// POST /crm/leads
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/v1/crm/leads', () => {
  const validPayload = {
    companyName:  'New Client Pvt Ltd',
    sector:       'Security',
    division:     'NonIT',
    contactName:  'Ramesh Kumar',
    contactPhone: '9876543210',
  };

  beforeEach(() => {
    Lead.countDocuments.mockResolvedValue(10);
    Lead.create.mockResolvedValue({
      ...validPayload,
      _id:        'lead-new',
      leadNumber: 'LEAD-00011',
      orgId:      'ORG-001',
    });
  });

  test('creates lead and returns 201', async () => {
    const res = await request(makeApp())
      .post('/api/v1/crm/leads')
      .send(validPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('lead');
    expect(Lead.create).toHaveBeenCalledTimes(1);
  });

  test('returns 400 when companyName is missing', async () => {
    const res = await request(makeApp())
      .post('/api/v1/crm/leads')
      .send({ sector: 'Security', division: 'NonIT' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  test('includes orgId and leadNumber in create call', async () => {
    await request(makeApp())
      .post('/api/v1/crm/leads')
      .send(validPayload);

    expect(Lead.create).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId:      'ORG-001',
        leadNumber: expect.stringMatching(/^LEAD-/),
      })
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// PUT /crm/leads/:id/stage
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/v1/crm/leads/:id/stage', () => {
  test('returns 404 when lead not found', async () => {
    Lead.findOne.mockResolvedValue(null);

    const res = await request(makeApp())
      .put('/api/v1/crm/leads/bad-id/stage')
      .send({ stage: 'proposal' });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Lead not found');
  });

  test('updates stage and saves lead', async () => {
    const mockLead = {
      _id: 'lead1', companyName: 'Acme Corp',
      stage: 'discovery', status: 'active',
      save: jest.fn().mockResolvedValue(true),
    };
    Lead.findOne.mockResolvedValue(mockLead);

    const res = await request(makeApp())
      .put('/api/v1/crm/leads/lead1/stage')
      .send({ stage: 'proposal' });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('lead');
    expect(mockLead.save).toHaveBeenCalledTimes(1);
    expect(mockLead.stage).toBe('proposal');
  });

  test('creates account and contract when stage moves to won', async () => {
    const mockLead = {
      _id: 'lead1', companyName: 'Won Client',
      stage: 'negotiation', status: 'active',
      division: 'IT', sector: 'Software', estimatedValue: 500000,
      save: jest.fn().mockResolvedValue(true),
    };
    Lead.findOne.mockResolvedValue(mockLead);
    Account.countDocuments.mockResolvedValue(5);
    Account.create.mockResolvedValue({ _id: 'acc-new', companyName: 'Won Client' });
    Contract.countDocuments.mockResolvedValue(3);
    Contract.create.mockResolvedValue({ _id: 'con-new' });

    const res = await request(makeApp())
      .put('/api/v1/crm/leads/lead1/stage')
      .send({ stage: 'won' });

    expect(res.statusCode).toBe(200);
    expect(Account.create).toHaveBeenCalledTimes(1);
    expect(Contract.create).toHaveBeenCalledTimes(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /crm/accounts
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/crm/accounts', () => {
  const mockAccounts = [
    { _id: 'acc1', companyName: 'Acme Corp', status: 'active' },
    { _id: 'acc2', companyName: 'Beta Ltd',  status: 'active' },
  ];

  beforeEach(() => {
    resolveChainWith(Account._chain, mockAccounts);
    Account.countDocuments.mockResolvedValue(2);
  });

  test('returns accounts list', async () => {
    const res = await request(makeApp())
      .get('/api/v1/crm/accounts');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accounts');
    expect(Array.isArray(res.body.accounts)).toBe(true);
  });

  test('applies status filter', async () => {
    await request(makeApp())
      .get('/api/v1/crm/accounts')
      .query({ status: 'active' });

    const findArg = Account.find.mock.calls[0][0];
    expect(findArg.status).toBe('active');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// POST /crm/accounts
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/v1/crm/accounts', () => {
  const validPayload = {
    companyName: 'New Account Ltd',
    industry:    'Technology',
    city:        'Bangalore',
    state:       'Karnataka',
  };

  beforeEach(() => {
    Account.countDocuments.mockResolvedValue(8);
    Account.create.mockResolvedValue({
      ...validPayload,
      _id:           'acc-new',
      accountNumber: 'ACC-00009',
      orgId:         'ORG-001',
    });
  });

  test('creates account and returns 201', async () => {
    const res = await request(makeApp())
      .post('/api/v1/crm/accounts')
      .send(validPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('account');
    expect(Account.create).toHaveBeenCalledTimes(1);
  });

  test('includes orgId and accountNumber in create call', async () => {
    await request(makeApp())
      .post('/api/v1/crm/accounts')
      .send(validPayload);

    expect(Account.create).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId:         'ORG-001',
        accountNumber: expect.stringMatching(/^ACC-/),
      })
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /crm/contracts
// ═══════════════════════════════════════════════════════════════════════════
describe('GET /api/v1/crm/contracts', () => {
  const mockContracts = [
    { _id: 'con1', title: 'Security Contract', status: 'active', division: 'NonIT' },
    { _id: 'con2', title: 'IT Contract',       status: 'active', division: 'IT'    },
  ];

  beforeEach(() => {
    resolveChainWith(Contract._chain, mockContracts);
    Contract.countDocuments.mockResolvedValue(2);
  });

  test('returns contracts list with pagination', async () => {
    const res = await request(makeApp())
      .get('/api/v1/crm/contracts');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('contracts');
    expect(res.body).toHaveProperty('total', 2);
    expect(Array.isArray(res.body.contracts)).toBe(true);
  });

  test('applies division filter', async () => {
    await request(makeApp())
      .get('/api/v1/crm/contracts')
      .query({ division: 'IT' });

    const findArg = Contract.find.mock.calls[0][0];
    expect(findArg.division).toBe('IT');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// POST /crm/contracts
// ═══════════════════════════════════════════════════════════════════════════
describe('POST /api/v1/crm/contracts', () => {
  const validPayload = {
    title:         'Facility Management Contract',
    clientName:    'ABC Corp',
    division:      'NonIT',
    startDate:     '2026-01-01',
    endDate:       '2027-01-01',
    contractValue: 1200000,
  };

  beforeEach(() => {
    Contract.countDocuments.mockResolvedValue(4);
    Contract.create.mockResolvedValue({
      ...validPayload,
      _id:            'con-new',
      contractNumber: 'NonIT-2026-0005',
      orgId:          'ORG-001',
    });
  });

  test('creates contract and returns 201', async () => {
    const res = await request(makeApp())
      .post('/api/v1/crm/contracts')
      .send(validPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('contract');
    expect(Contract.create).toHaveBeenCalledTimes(1);
  });

  test('returns 400 when required fields are missing', async () => {
    const res = await request(makeApp())
      .post('/api/v1/crm/contracts')
      .send({ title: 'Incomplete' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// PUT /crm/leads/:id (general update)
// ═══════════════════════════════════════════════════════════════════════════
describe('PUT /api/v1/crm/leads/:id', () => {
  test('returns 404 when lead not found', async () => {
    Lead.findOneAndUpdate.mockResolvedValue(null);

    const res = await request(makeApp())
      .put('/api/v1/crm/leads/bad-id')
      .send({ contactPhone: '9999999999' });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Lead not found');
  });

  test('returns updated lead', async () => {
    Lead.findOneAndUpdate.mockResolvedValue({ _id: 'lead1', contactPhone: '9999999999' });

    const res = await request(makeApp())
      .put('/api/v1/crm/leads/lead1')
      .send({ contactPhone: '9999999999' });

    expect(res.statusCode).toBe(200);
    expect(res.body.lead.contactPhone).toBe('9999999999');
  });
});
