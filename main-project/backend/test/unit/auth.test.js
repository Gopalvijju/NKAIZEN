const { authenticate } = require('../../src/middleware/auth');
const jwt = require('jsonwebtoken');
const User = require('../../src/models/User.model');

jest.mock('../../src/models/User.model');
jest.mock('jsonwebtoken');

describe('Auth Middleware Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      header: jest.fn(),
      headers: {},
      params: {},
      query: {},
      body: {}
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    next = jest.fn();
    process.env.JWT_SECRET = 'test_secret';
    process.env.NODE_ENV = 'production';
  });

  test('should return 401 if Authorization header is missing', async () => {
    req.header.mockReturnValue(null);
    
    await authenticate(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Missing Authentication header' });
    expect(next).not.toHaveBeenCalled();
  });

  test('should return 401 if Authorization header does not start with Bearer', async () => {
    req.header.mockReturnValue('Basic some_token');
    
    await authenticate(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Missing Authentication header' });
  });

  test('should bypass authentication for mock tokens in development', async () => {
    process.env.NODE_ENV = 'development';
    req.header.mockReturnValue('Bearer mock-token-employee');
    
    await authenticate(req, res, next);
    
    expect(req.user).toBeDefined();
    expect(req.user.role).toBe('employee');
    expect(next).toHaveBeenCalled();
  });

  test('should return 401 if token is invalid', async () => {
    req.header.mockReturnValue('Bearer invalid_token');
    jwt.verify.mockImplementation(() => { throw new Error('Invalid token'); });
    
    await authenticate(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
  });

  test('should populate req.user if token is valid', async () => {
    req.header.mockReturnValue('Bearer valid_token');
    jwt.verify.mockReturnValue({ userId: 'user123' });
    
    const mockUser = { _id: 'user123', isActive: true, orgId: 'org1', email: 'test@test.com' };
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser)
    });
    
    await authenticate(req, res, next);
    
    expect(req.user).toEqual(mockUser);
    expect(req.orgId).toBe('org1');
    expect(next).toHaveBeenCalled();
  });

  test('should return 401 if user is not found', async () => {
    req.header.mockReturnValue('Bearer valid_token');
    jwt.verify.mockReturnValue({ userId: 'user123' });
    
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(null)
    });
    
    await authenticate(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'User not found' });
  });
});
