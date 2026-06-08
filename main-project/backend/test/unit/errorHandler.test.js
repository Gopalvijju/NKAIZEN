'use strict';

jest.mock('../../src/utils/logger', () => ({
  error: jest.fn(),
  info:  jest.fn(),
  warn:  jest.fn()
}));

const errorHandler = require('../../src/middleware/errorHandler');

// Helper — build minimal req/res/next objects
function makeReq(path = '/test') {
  return { path };
}

function makeRes() {
  const res = {
    _status: null,
    _body: null,
    status(code) { this._status = code; return this; },
    json(body)   { this._body  = body;  return this; }
  };
  return res;
}

describe('errorHandler middleware', () => {
  const next = jest.fn();

  afterEach(() => jest.clearAllMocks());

  it('returns 400 with details for Mongoose ValidationError', () => {
    const err = {
      name: 'ValidationError',
      message: 'Validation failed',
      stack: '',
      errors: {
        name: { message: 'name is required' },
        orgId: { message: 'orgId is required' }
      }
    };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(400);
    expect(res._body.error).toBe('Validation failed');
    expect(res._body.details).toContain('name is required');
  });

  it('returns 400 for CastError (invalid ObjectId)', () => {
    const err = { name: 'CastError', message: 'bad id', stack: '' };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(400);
    expect(res._body.error).toBe('Invalid ID format');
  });

  it('returns 409 for duplicate key error (code 11000)', () => {
    const err = {
      name: 'MongoServerError',
      code: 11000,
      message: 'dup key',
      stack: '',
      keyPattern: { email: 1 }
    };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(409);
    expect(res._body.error).toMatch(/email/);
  });

  it('returns 400 for SequelizeValidationError', () => {
    const err = {
      name: 'SequelizeValidationError',
      message: 'Validation error',
      stack: '',
      errors: [{ message: 'orgId cannot be null' }]
    };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(400);
    expect(res._body.details).toContain('orgId cannot be null');
  });

  it('returns 500 for unknown errors in non-production', () => {
    process.env.NODE_ENV = 'test';
    const err = { name: 'Error', message: 'something broke', stack: '' };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(500);
    expect(res._body.error).toBe('something broke');
  });

  it('hides message with "Internal server error" in production', () => {
    process.env.NODE_ENV = 'production';
    const err = { name: 'Error', message: 'DB credentials wrong', stack: '', statusCode: 500 };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._body.error).toBe('Internal server error');
    process.env.NODE_ENV = 'test';
  });

  it('uses err.statusCode when set', () => {
    const err = { name: 'Error', message: 'Not found', stack: '', statusCode: 404 };
    const res = makeRes();
    errorHandler(err, makeReq(), res, next);

    expect(res._status).toBe(404);
  });

  it('logs the error with path info', () => {
    const logger = require('../../src/utils/logger');
    const err = { name: 'Error', message: 'boom', stack: 'stack-trace' };
    errorHandler(err, makeReq('/api/v1/test'), makeRes(), next);

    expect(logger.error).toHaveBeenCalledWith(
      'Unhandled error:',
      expect.objectContaining({ path: '/api/v1/test' })
    );
  });
});
