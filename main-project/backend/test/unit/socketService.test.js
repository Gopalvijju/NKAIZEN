'use strict';

jest.mock('../../src/config/redis', () => ({
  client: { isOpen: false } // Disable Redis adapter path in tests
}));

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  debug: jest.fn(),
  error: jest.fn()
}));

jest.mock('jsonwebtoken');

const jwt = require('jsonwebtoken');
const { socketHandler } = require('../../src/services/socketService');

// ── Helpers ──────────────────────────────────────────────────────────────────
function makeMockIo() {
  const handlers = {};
  const io = {
    use: jest.fn((fn) => { io._middleware = fn; }),
    on: jest.fn((event, fn) => { handlers[event] = fn; }),
    to: jest.fn(() => ({ emit: jest.fn() })),
    _handlers: handlers,
    _middleware: null
  };
  io.emitToOrg = undefined;
  io.emitToSite = undefined;
  return io;
}

function makeSocket(overrides = {}) {
  const listeners = {};
  return {
    id: 'socket-id-123',
    user: null,
    handshake: { auth: {}, headers: {} },
    emit: jest.fn(),
    join: jest.fn(),
    on: jest.fn((event, fn) => { listeners[event] = fn; }),
    _listeners: listeners,
    ...overrides
  };
}

function runMiddleware(io, socket) {
  return new Promise((resolve, reject) => {
    io._middleware(socket, (err) => (err ? reject(err) : resolve()));
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────────
describe('socketHandler', () => {
  let io;

  beforeEach(() => {
    io = makeMockIo();
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-key';
    socketHandler(io);
  });

  afterEach(() => jest.clearAllMocks());

  // ── Authentication middleware ──────────────────────────────────────────────
  describe('auth middleware', () => {
    it('rejects connections with no token', async () => {
      const socket = makeSocket();
      await expect(runMiddleware(io, socket)).rejects.toThrow('Authentication required');
    });

    it('rejects invalid JWT with a clear error', async () => {
      const socket = makeSocket({ handshake: { auth: { token: 'bad.token' }, headers: {} } });
      jwt.verify.mockImplementation(() => { throw new Error('invalid signature'); });

      await expect(runMiddleware(io, socket)).rejects.toThrow('Invalid or expired token');
    });

    it('allows valid JWT and attaches decoded user to socket', async () => {
      const decoded = { userId: 'USR-1', orgId: 'ORG-001', role: 'admin' };
      jwt.verify.mockReturnValue(decoded);
      const socket = makeSocket({ handshake: { auth: { token: 'valid.jwt.token' }, headers: {} } });

      await runMiddleware(io, socket);

      expect(socket.user).toEqual(decoded);
    });

    it('accepts bearer tokens from Authorization header', async () => {
      const decoded = { userId: 'USR-2', orgId: 'ORG-001' };
      jwt.verify.mockReturnValue(decoded);
      const socket = makeSocket({
        handshake: { auth: {}, headers: { authorization: 'Bearer header.jwt.token' } }
      });

      await runMiddleware(io, socket);

      expect(jwt.verify).toHaveBeenCalledWith('header.jwt.token', expect.anything());
    });

    it('allows mock tokens in development mode', async () => {
      process.env.NODE_ENV = 'development';
      const socket = makeSocket({ handshake: { auth: { token: 'mock-admin' }, headers: {} } });

      await runMiddleware(io, socket);

      expect(socket.user.role).toBe('master');
      expect(socket.user.orgId).toBe('ORG-001');
    });

    it('sets employee role for mock-employee tokens in development', async () => {
      process.env.NODE_ENV = 'development';
      const socket = makeSocket({ handshake: { auth: { token: 'mock-employee-123' }, headers: {} } });

      await runMiddleware(io, socket);

      expect(socket.user.role).toBe('employee');
    });
  });

  // ── connection event ───────────────────────────────────────────────────────
  describe('connection handler', () => {
    function simulateConnection(socket) {
      io._handlers['connection'](socket);
    }

    it('registers join_org, join_site, disconnect listeners on connection', () => {
      const socket = makeSocket({ user: { orgId: 'ORG-001', id: 'USR-1' } });
      simulateConnection(socket);

      expect(socket.on).toHaveBeenCalledWith('join_org', expect.any(Function));
      expect(socket.on).toHaveBeenCalledWith('join_site', expect.any(Function));
      expect(socket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
    });

    it('join_org allows user to join their own org room', () => {
      const socket = makeSocket({ user: { orgId: 'ORG-001', id: 'USR-1' } });
      simulateConnection(socket);

      socket._listeners['join_org']('ORG-001');

      expect(socket.join).toHaveBeenCalledWith('org_ORG-001');
      expect(socket.emit).not.toHaveBeenCalled();
    });

    it('join_org blocks cross-org room access', () => {
      const socket = makeSocket({ user: { orgId: 'ORG-001', id: 'USR-1' } });
      simulateConnection(socket);

      socket._listeners['join_org']('ORG-999');

      expect(socket.join).not.toHaveBeenCalled();
      expect(socket.emit).toHaveBeenCalledWith('error', {
        message: 'Forbidden: cannot join another org room'
      });
    });

    it('join_org rejects socket with no user orgId', () => {
      const socket = makeSocket({ user: null });
      simulateConnection(socket);

      socket._listeners['join_org']('ORG-001');

      expect(socket.emit).toHaveBeenCalledWith('error', expect.objectContaining({ message: expect.any(String) }));
    });

    it('join_site allows joining any site within authenticated session', () => {
      const socket = makeSocket({ user: { orgId: 'ORG-001', id: 'USR-1' } });
      simulateConnection(socket);

      socket._listeners['join_site']('SITE-42');

      expect(socket.join).toHaveBeenCalledWith('site_SITE-42');
    });

    it('join_site blocks unauthenticated sockets', () => {
      const socket = makeSocket({ user: null });
      simulateConnection(socket);

      socket._listeners['join_site']('SITE-42');

      expect(socket.join).not.toHaveBeenCalled();
      expect(socket.emit).toHaveBeenCalledWith('error', { message: 'Forbidden' });
    });
  });

  // ── emit helpers ──────────────────────────────────────────────────────────
  describe('emit helpers', () => {
    it('emitToOrg calls io.to with the org room', () => {
      const mockEmit = jest.fn();
      io.to = jest.fn(() => ({ emit: mockEmit }));

      socketHandler(io);
      io.emitToOrg('ORG-001', 'alert', { msg: 'test' });

      expect(io.to).toHaveBeenCalledWith('org_ORG-001');
      expect(mockEmit).toHaveBeenCalledWith('alert', { msg: 'test' });
    });

    it('emitToSite calls io.to with the site room', () => {
      const mockEmit = jest.fn();
      io.to = jest.fn(() => ({ emit: mockEmit }));

      socketHandler(io);
      io.emitToSite('SITE-001', 'presence', { count: 5 });

      expect(io.to).toHaveBeenCalledWith('site_SITE-001');
      expect(mockEmit).toHaveBeenCalledWith('presence', { count: 5 });
    });
  });
});
