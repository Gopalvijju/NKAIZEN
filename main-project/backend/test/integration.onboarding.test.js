process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');

// Mock models and heavy services before app loads
jest.mock('../src/models/User.model', () => ({ findOne: jest.fn() }));
jest.mock('uuid', () => ({ v4: () => 'mock-uuid' }));

// Mock onboardingService with default implementations that tests override per-case
jest.mock('../src/services/onboardingService', () => ({
  createTenant: jest.fn(),
  verifyEmail: jest.fn(),
  saveStep: jest.fn(),
  generateResumeLink: jest.fn()
}));

const onboardingService = require('../src/services/onboardingService');
const { app } = require('../src/app');

const BASE = '/api/v1/public';

const VALID_BODY = {
  name: 'Arvind Test',
  email: 'arvind@test.com',
  password: 'Password@123',
  mobile: '9876543210',
  companyName: 'TestCo'
};

describe('Integration: POST /api/v1/public/register', () => {
  beforeEach(() => jest.clearAllMocks());

  test('400 when name is missing', async () => {
    const { name: _n, ...body } = VALID_BODY;
    const res = await request(app).post(`${BASE}/register`).send(body);
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('400 when email is missing', async () => {
    const { email: _e, ...body } = VALID_BODY;
    const res = await request(app).post(`${BASE}/register`).send(body);
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('201 success — returns orgId and message', async () => {
    onboardingService.createTenant.mockResolvedValue({ orgId: 'ORG-TEST', userId: 'U-TEST' });
    const res = await request(app).post(`${BASE}/register`).send(VALID_BODY);
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('orgId', 'ORG-TEST');
    expect(res.body).toHaveProperty('message');
  });

  test('409 duplicate email — service throws status 409', async () => {
    const err = Object.assign(new Error('Email already registered'), { status: 409 });
    onboardingService.createTenant.mockRejectedValue(err);
    const res = await request(app).post(`${BASE}/register`).send(VALID_BODY);
    expect(res.statusCode).toBe(409);
    expect(res.body).toHaveProperty('error', 'Email already registered');
  });
});

describe('Integration: POST /api/v1/public/verify-email', () => {
  beforeEach(() => jest.clearAllMocks());

  test('400 when otp is missing', async () => {
    const res = await request(app).post(`${BASE}/verify-email`).send({ email: 'arvind@test.com' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('400 when email is missing', async () => {
    const res = await request(app).post(`${BASE}/verify-email`).send({ otp: '123456' });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('200 success — returns token, orgId, nextStep', async () => {
    onboardingService.verifyEmail.mockResolvedValue({
      token: 'jwt-abc',
      orgId: 'ORG-TEST'
    });
    const res = await request(app)
      .post(`${BASE}/verify-email`)
      .send({ email: 'arvind@test.com', otp: '123456' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token', 'jwt-abc');
    expect(res.body).toHaveProperty('orgId', 'ORG-TEST');
    expect(res.body).toHaveProperty('nextStep');
  });
});
