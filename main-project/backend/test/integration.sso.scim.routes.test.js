/**
 * Integration tests: sso.routes.js + scim.routes.js
 *
 * Key notes:
 *  - Both routers require auth and models at module top — use jest.mock(), not DI
 *  - authorize() is called with an array arg; mock returns a flat pass-through
 *  - Organization.findOne() with .lean() requires mocking the full chain:
 *      mockReturnValue({ lean: () => Promise.resolve(org) })
 *  - SCIM auth requires BOTH: Authorization: Bearer <token> AND x-org-id header
 *  - SSO /login tested only on deterministic error branches (400s) to avoid
 *    decryption complexity from the aes-256-gcm clientSecretEnc field
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';
process.env.OIDC_REDIRECT_URI = 'http://localhost:3000/api/v1/sso/callback';
process.env.FRONTEND_URL = 'http://localhost:4200';
process.env.SCIM_ENCRYPTION_KEY = '0'.repeat(64);
process.env.ENCRYPTION_KEY = '0'.repeat(64);

const request = require('supertest');
const express = require('express');

// Mock dependencies before any require of the routers
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { _id: 'user123', id: 'user123', orgId: 'ORG-001', role: 'master', email: 'admin@test.com' };
    req.orgId = 'ORG-001';
    next();
  },
  authorize: () => (_req, _res, next) => next()
}));

jest.mock('../src/models/Organization.model', () => ({
  findOne: jest.fn()
}));

jest.mock('../src/models/User.model', () => ({
  findOne: jest.fn(),
  find:    jest.fn(),
  countDocuments: jest.fn(),
  create:  jest.fn()
}));

jest.mock('../src/models/UserAudit.model', () => ({
  create: jest.fn().mockResolvedValue({})
}));

jest.mock('../src/utils/logger', () => ({
  info:  jest.fn(),
  warn:  jest.fn(),
  error: jest.fn(),
  debug: jest.fn()
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock-jwt-token'),
  verify: jest.fn()
}));

jest.mock('openid-client', () => ({
  Issuer: {
    discover: jest.fn().mockResolvedValue({
      Client: jest.fn().mockImplementation(() => ({
        authorizationUrl: jest.fn().mockReturnValue('https://login.microsoft.com/auth'),
        callbackParams:   jest.fn().mockReturnValue({}),
        callback:         jest.fn().mockResolvedValue({
          claims: jest.fn().mockReturnValue({
            email: 'ssouser@contoso.com',
            name:  'SSO User',
            sub:   'azure-sub-123',
            groups: []
          })
        })
      }))
    })
  },
  generators: {
    state: jest.fn().mockReturnValue('mock-state-value'),
    nonce: jest.fn().mockReturnValue('mock-nonce-value')
  }
}), { virtual: true });

const Organization = require('../src/models/Organization.model');
const User         = require('../src/models/User.model');
const ssoRouter    = require('../src/routes/sso.routes');
const scimRouter   = require('../src/routes/scim.routes');

// App builders
function makeSsoApp() {
  const app = express();
  app.use(express.json());
  app.use('/sso', ssoRouter);
  return app;
}

function makeScimApp() {
  const app = express();
  app.use(express.json());
  app.use('/scim/v2', scimRouter);
  return app;
}

afterEach(() => jest.clearAllMocks());

// ── SSO Routes ────────────────────────────────────────────────────────────────

describe('GET /sso/login', () => {
  test('returns 400 when orgId query param is missing', async () => {
    const res = await request(makeSsoApp())
      .get('/sso/login');

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/orgId is required/i);
  });

  test('returns 400 when SSO is not enabled for the org', async () => {
    Organization.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ oidc: { enabled: false } })
    });

    const res = await request(makeSsoApp())
      .get('/sso/login')
      .query({ orgId: 'ORG-001' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/not enabled/i);
  });

  test('returns 400 when org has no oidc config', async () => {
    Organization.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ oidc: null })
    });

    const res = await request(makeSsoApp())
      .get('/sso/login')
      .query({ orgId: 'ORG-001' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/not enabled/i);
  });
});

describe('GET /sso/config', () => {
  test('returns oidc config without clientSecretEnc for authenticated admin', async () => {
    Organization.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          oidc: {
            enabled: true,
            issuerUrl: 'https://login.microsoftonline.com/tenant/v2.0',
            clientId: 'client-abc',
            clientSecretEnc: 'encryptedvalue:iv:tag',
            scimEnabled: true
          },
          subscription: { plan: 'enterprise' }
        })
      })
    });

    const res = await request(makeSsoApp())
      .get('/sso/config')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('oidc');
    expect(res.body.oidc.clientSecretEnc).toBeUndefined();
    expect(res.body.oidc.clientSecretSet).toBe(true);
    expect(res.body.oidc.enabled).toBe(true);
  });

  test('returns 404 when org not found', async () => {
    Organization.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    const res = await request(makeSsoApp())
      .get('/sso/config')
      .set('Authorization', 'Bearer mock-token');

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

describe('PUT /sso/config', () => {
  test('saves SSO config and returns success message for master role', async () => {
    const mockOrg = {
      orgId: 'ORG-001',
      subscription: { plan: 'enterprise' },
      oidc: {},
      save: jest.fn().mockResolvedValue(true)
    };
    Organization.findOne.mockResolvedValue(mockOrg);

    const res = await request(makeSsoApp())
      .put('/sso/config')
      .set('Authorization', 'Bearer mock-token')
      .send({
        issuerUrl:    'https://login.microsoftonline.com/tenant/v2.0',
        clientId:     'client-xyz',
        clientSecret: 'supersecret',
        redirectUri:  'https://api.example.com/sso/callback',
        enabled:      true
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/saved/i);
    expect(mockOrg.save).toHaveBeenCalledTimes(1);
    expect(mockOrg.oidc.issuerUrl).toBe('https://login.microsoftonline.com/tenant/v2.0');
  });

  test('generates scimToken when scimEnabled is set to true for first time', async () => {
    const mockOrg = {
      orgId: 'ORG-001',
      subscription: { plan: 'enterprise' },
      oidc: { scimToken: undefined },
      save: jest.fn().mockResolvedValue(true)
    };
    Organization.findOne.mockResolvedValue(mockOrg);

    const res = await request(makeSsoApp())
      .put('/sso/config')
      .set('Authorization', 'Bearer mock-token')
      .send({ scimEnabled: true });

    expect(res.statusCode).toBe(200);
    expect(res.body.scimToken).toBeDefined();
    expect(typeof res.body.scimToken).toBe('string');
    expect(res.body.scimToken.length).toBeGreaterThan(16);
  });

  test('returns 404 when org not found', async () => {
    Organization.findOne.mockResolvedValue(null);

    const res = await request(makeSsoApp())
      .put('/sso/config')
      .set('Authorization', 'Bearer mock-token')
      .send({ enabled: true });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});

// ── SCIM Routes ───────────────────────────────────────────────────────────────

const SCIM_TOKEN = 'scim-test-token-abc';
const ORG_ID = 'ORG-001';

function scimOrgMock() {
  return Organization.findOne.mockReturnValue({
    lean: jest.fn().mockResolvedValue({
      oidc: { scimEnabled: true, scimToken: SCIM_TOKEN }
    })
  });
}

describe('GET /scim/v2/Users', () => {
  test('returns SCIM ListResponse format with valid token', async () => {
    scimOrgMock();

    const mockUsers = [
      { _id: { toString: () => 'uid1' }, email: 'a@contoso.com', name: 'Alice', isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { _id: { toString: () => 'uid2' }, email: 'b@contoso.com', name: 'Bob',   isActive: true, createdAt: new Date(), updatedAt: new Date() }
    ];

    User.find.mockReturnValue({
      skip:  jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockUsers)
      })
    });
    User.countDocuments.mockResolvedValue(2);

    const res = await request(makeScimApp())
      .get('/scim/v2/Users')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID);

    expect(res.statusCode).toBe(200);
    expect(res.body.schemas).toContain('urn:ietf:params:scim:api:messages:2.0:ListResponse');
    expect(res.body).toHaveProperty('Resources');
    expect(res.body.totalResults).toBe(2);
    expect(res.body.Resources).toHaveLength(2);
    expect(res.body.Resources[0].userName).toBe('a@contoso.com');
  });

  test('returns 401 when no Authorization header provided', async () => {
    scimOrgMock();

    const res = await request(makeScimApp())
      .get('/scim/v2/Users')
      .set('x-org-id', ORG_ID);

    expect(res.statusCode).toBe(401);
  });

  test('returns 400 when x-org-id header is missing', async () => {
    const res = await request(makeScimApp())
      .get('/scim/v2/Users')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`);

    expect(res.statusCode).toBe(400);
  });

  test('returns 401 when SCIM token is invalid', async () => {
    Organization.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        oidc: { scimEnabled: true, scimToken: SCIM_TOKEN }
      })
    });

    const res = await request(makeScimApp())
      .get('/scim/v2/Users')
      .set('Authorization', 'Bearer wrong-token')
      .set('x-org-id', ORG_ID);

    expect(res.statusCode).toBe(401);
  });
});

describe('POST /scim/v2/Users', () => {
  test('provisions a new user and returns 201 SCIM user object', async () => {
    scimOrgMock();
    User.findOne.mockResolvedValue(null); // user does not exist yet

    const newUser = {
      _id: { toString: () => 'newuid1' },
      email: 'carol@contoso.com',
      name: 'Carol Jones',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    User.create.mockResolvedValue(newUser);

    const res = await request(makeScimApp())
      .post('/scim/v2/Users')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID)
      .send({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'carol@contoso.com',
        name: { givenName: 'Carol', familyName: 'Jones', formatted: 'Carol Jones' },
        emails: [{ value: 'carol@contoso.com', primary: true }],
        active: true
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.schemas).toContain('urn:ietf:params:scim:schemas:core:2.0:User');
    expect(res.body.userName).toBe('carol@contoso.com');
    expect(res.body.active).toBe(true);
  });

  test('returns 409 when user already exists', async () => {
    scimOrgMock();
    User.findOne.mockResolvedValue({ email: 'carol@contoso.com' }); // already exists

    const res = await request(makeScimApp())
      .post('/scim/v2/Users')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID)
      .send({ userName: 'carol@contoso.com', name: { formatted: 'Carol Jones' } });

    expect(res.statusCode).toBe(409);
    expect(res.body.detail).toMatch(/already exists/i);
  });

  test('returns 400 when userName is not provided', async () => {
    scimOrgMock();

    const res = await request(makeScimApp())
      .post('/scim/v2/Users')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID)
      .send({ name: { formatted: 'No Username' } });

    expect(res.statusCode).toBe(400);
    expect(res.body.detail).toMatch(/userName is required/i);
  });
});

describe('GET /scim/v2/Users/:id', () => {
  test('returns single user in SCIM format', async () => {
    scimOrgMock();

    const mockUser = {
      _id: { toString: () => 'uid-single' },
      email: 'dave@contoso.com',
      name: 'Dave Smith',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    User.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue(mockUser)
    });

    const res = await request(makeScimApp())
      .get('/scim/v2/Users/uid-single')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID);

    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe('uid-single');
    expect(res.body.userName).toBe('dave@contoso.com');
    expect(res.body.schemas).toContain('urn:ietf:params:scim:schemas:core:2.0:User');
  });

  test('returns 404 when user not found', async () => {
    scimOrgMock();
    User.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue(null)
    });

    const res = await request(makeScimApp())
      .get('/scim/v2/Users/nonexistent-id')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID);

    expect(res.statusCode).toBe(404);
    expect(res.body.detail).toMatch(/not found/i);
  });
});

describe('PATCH /scim/v2/Users/:id', () => {
  test('deactivates user when active is set to false', async () => {
    scimOrgMock();

    const mockUser = {
      _id: { toString: () => 'uid-patch' },
      email: 'eve@contoso.com',
      name: 'Eve',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      save: jest.fn().mockResolvedValue(true)
    };
    User.findOne.mockResolvedValue(mockUser);

    const res = await request(makeScimApp())
      .patch('/scim/v2/Users/uid-patch')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID)
      .send({
        schemas: ['urn:ietf:params:scim:api:messages:2.0:PatchOp'],
        Operations: [{ op: 'Replace', value: { active: false } }]
      });

    expect(res.statusCode).toBe(200);
    expect(mockUser.isActive).toBe(false);
    expect(mockUser.save).toHaveBeenCalledTimes(1);
    expect(res.body.active).toBe(false);
  });

  test('returns 404 when user to patch is not found', async () => {
    scimOrgMock();
    User.findOne.mockResolvedValue(null);

    const res = await request(makeScimApp())
      .patch('/scim/v2/Users/no-such-user')
      .set('Authorization', `Bearer ${SCIM_TOKEN}`)
      .set('x-org-id', ORG_ID)
      .send({ Operations: [{ op: 'Replace', value: { active: false } }] });

    expect(res.statusCode).toBe(404);
  });
});
