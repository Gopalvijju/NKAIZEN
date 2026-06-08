// Integration tests for Recruitment routes — offers, offer letters, onboarding handoff
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => { req.user = { _id: 'u1', role: 'hr_mgr' }; req.orgId = 'ORG-001'; next(); },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

const candidateWithOffer = {
  _id: 'c1', orgId: 'ORG-001', name: 'Rajesh Kumar', email: 'rajesh@x.com', phone: '9000000009',
  status: 'offered', offer: { designation: 'Security Guard', ctc: 360000, grade: 'G3', joiningDate: '2026-07-01' }
};

jest.mock('../src/models/Candidate.model', () => {
  const leanChain = { lean: jest.fn() };
  return {
    findOne: jest.fn().mockReturnValue(leanChain),
    findOneAndUpdate: jest.fn(),
    find: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }) }),
    create: jest.fn(),
    _leanChain: leanChain,
  };
});

jest.mock('../src/models/JobPosting.model', () => ({
  find: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }) }),
  findOne: jest.fn(),
  create: jest.fn(),
}));

const Candidate = require('../src/models/Candidate.model');
const recruitmentRoutes = require('../src/routes/recruitment.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/recruitment', recruitmentRoutes);
  return app;
}

describe('Recruitment routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('POST /candidates/:id/offer extends an offer', async () => {
    Candidate.findOneAndUpdate.mockResolvedValue(candidateWithOffer);
    const res = await request(makeApp()).post('/api/v1/recruitment/candidates/c1/offer')
      .send({ designation: 'Security Guard', ctc: 360000, joiningDate: '2026-07-01', grade: 'G3' });
    expect(res.statusCode).toBe(200);
    expect(res.body.candidate.status).toBe('offered');
    expect(res.body.offer.designation).toBe('Security Guard');
  });

  test('POST /candidates/:id/offer 400 when fields missing', async () => {
    const res = await request(makeApp()).post('/api/v1/recruitment/candidates/c1/offer').send({ designation: 'X' });
    expect(res.statusCode).toBe(400);
  });

  test('POST /candidates/:id/offer 404 when candidate not found', async () => {
    Candidate.findOneAndUpdate.mockResolvedValue(null);
    const res = await request(makeApp()).post('/api/v1/recruitment/candidates/zzz/offer')
      .send({ designation: 'Guard', ctc: 100000, joiningDate: '2026-07-01' });
    expect(res.statusCode).toBe(404);
  });

  test('GET /candidates/:id/offer-letter returns printable HTML', async () => {
    Candidate._leanChain.lean.mockResolvedValue(candidateWithOffer);
    const res = await request(makeApp()).get('/api/v1/recruitment/candidates/c1/offer-letter');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Letter of Offer');
    expect(res.text).toContain('Rajesh Kumar');
    expect(res.text).toContain('Security Guard');
  });

  test('POST /candidates/:id/onboard returns HR handoff payload + marks hired', async () => {
    Candidate.findOneAndUpdate.mockResolvedValue({ ...candidateWithOffer, status: 'hired' });
    const res = await request(makeApp()).post('/api/v1/recruitment/candidates/c1/onboard').send({ sector: 'Security' });
    expect(res.statusCode).toBe(200);
    expect(res.body.handoff.name).toBe('Rajesh Kumar');
    expect(res.body.handoff.division).toBe('NonIT');
    expect(res.body.handoff.designation).toBe('Security Guard');
    expect(res.body.handoff.ctc).toBe(360000);
  });

  test('PATCH /candidates/:id/status updates status', async () => {
    Candidate.findOneAndUpdate.mockResolvedValue({ ...candidateWithOffer, status: 'interview_scheduled' });
    const res = await request(makeApp()).patch('/api/v1/recruitment/candidates/c1/status').send({ status: 'interview_scheduled' });
    expect(res.statusCode).toBe(200);
    expect(res.body.candidate.status).toBe('interview_scheduled');
  });
});
