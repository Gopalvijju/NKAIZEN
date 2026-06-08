'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const express = require('express');

// ── Mocks ────────────────────────────────────────────────────────────────────
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(), error: jest.fn(), debug: jest.fn(), warn: jest.fn()
}));
jest.mock('../../src/models/User.model');

const mockQuery         = jest.fn();
const mockCheckTriggers = jest.fn();

jest.mock('../../src/services/aiService', () => ({
  isLive:        true,
  model:         'meta/llama-3.3-70b-instruct',
  query:         mockQuery,
  checkTriggers: mockCheckTriggers
}));

// ── App fixture ──────────────────────────────────────────────────────────────
// Mount the router with a stub auth middleware (avoids real JWT/DB calls)
function buildApp() {
  const app = express();
  app.use(express.json());

  // Stub auth — inject user/orgId directly
  app.use((req, _res, next) => {
    req.user  = { _id: 'USR-1', name: 'Test User', role: 'hr_mgr' };
    req.orgId = 'ORG-001';
    next();
  });

  // Replace the router's own auth middleware so we don't hit JWT checks
  jest.mock('../../src/middleware/auth', () => ({
    authenticate: (_req, _res, next) => next(),
    orgIsolation: (_req, _res, next) => next()
  }));

  const router = require('../../src/routes/ai.routes');
  app.use('/api/v1/ai', router);

  app.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({ error: err.message });
  });

  return app;
}

describe('AI Routes', () => {
  let app;

  beforeAll(() => { app = buildApp(); });
  afterEach(() => jest.clearAllMocks());

  // ── GET /status ─────────────────────────────────────────────────────────
  describe('GET /api/v1/ai/status', () => {
    it('returns 200 with live mode info', async () => {
      const res = await request(app).get('/api/v1/ai/status');

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.mode).toBe('live');
      expect(res.body.model).toBe('meta/llama-3.3-70b-instruct');
      expect(res.body.features.conversationHistory).toBe(true);
    });
  });

  // ── POST /query ──────────────────────────────────────────────────────────
  describe('POST /api/v1/ai/query', () => {
    it('returns AI response for a valid message', async () => {
      mockQuery.mockResolvedValue({
        response: 'Your PF contribution is 12%.',
        tokensUsed: 45,
        model: 'meta/llama-3.3-70b-instruct',
        mode: 'live',
        error: false
      });

      const res = await request(app)
        .post('/api/v1/ai/query')
        .send({ message: 'What is my PF?' });

      expect(res.status).toBe(200);
      expect(res.body.response).toBe('Your PF contribution is 12%.');
      expect(res.body.error).toBe(false);
    });

    it('returns 400 when message is missing', async () => {
      const res = await request(app)
        .post('/api/v1/ai/query')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Message is required');
    });

    it('forwards history to aiService.query', async () => {
      mockQuery.mockResolvedValue({ response: 'ok', tokensUsed: 10, mode: 'live' });
      const history = [{ role: 'user', content: 'hi' }];

      await request(app)
        .post('/api/v1/ai/query')
        .send({ message: 'follow up', history });

      expect(mockQuery).toHaveBeenCalledWith(
        'follow up',
        expect.objectContaining({ history, orgId: 'ORG-001' })
      );
    });

    it('passes errors to error handler', async () => {
      mockQuery.mockRejectedValue(new Error('AI unavailable'));

      const res = await request(app)
        .post('/api/v1/ai/query')
        .send({ message: 'hello' });

      expect(res.status).toBe(500);
    });
  });

  // ── POST /chatbot ────────────────────────────────────────────────────────
  describe('POST /api/v1/ai/chatbot', () => {
    it('returns chatbot response', async () => {
      mockQuery.mockResolvedValue({ response: 'Hello!', mode: 'live' });

      const res = await request(app)
        .post('/api/v1/ai/chatbot')
        .send({ message: 'Hello' });

      expect(res.status).toBe(200);
      expect(res.body.response).toBe('Hello!');
    });

    it('injects system prompt containing org and user info', async () => {
      mockQuery.mockResolvedValue({ response: 'ok', mode: 'live' });

      await request(app)
        .post('/api/v1/ai/chatbot')
        .send({ message: 'test' });

      const callArgs = mockQuery.mock.calls[0][1];
      expect(callArgs.systemPrompt).toMatch(/NKAIZEN AI Assistant/);
      expect(callArgs.systemPrompt).toMatch(/Test User/);
      expect(callArgs.systemPrompt).toMatch(/ORG-001/);
    });
  });

  // ── POST /triggers ───────────────────────────────────────────────────────
  describe('POST /api/v1/ai/triggers', () => {
    it('returns trigger analysis results', async () => {
      mockCheckTriggers.mockResolvedValue([{ type: 'HIGH_ABSENTEEISM', severity: 'high' }]);

      const res = await request(app)
        .post('/api/v1/ai/triggers')
        .send({ eventType: 'ATTENDANCE_SUBMITTED', data: { date: '2026-04-01' } });

      expect(res.status).toBe(200);
      expect(res.body.triggers).toHaveLength(1);
      expect(res.body.triggers[0].type).toBe('HIGH_ABSENTEEISM');
    });

    it('calls checkTriggers with orgId and event data', async () => {
      mockCheckTriggers.mockResolvedValue([]);

      await request(app)
        .post('/api/v1/ai/triggers')
        .send({ eventType: 'PAYROLL_RUN', data: {} });

      expect(mockCheckTriggers).toHaveBeenCalledWith(
        'ORG-001',
        expect.objectContaining({ type: 'PAYROLL_RUN' })
      );
    });
  });
});
