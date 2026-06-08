const { createAdapter } = require('@socket.io/redis-adapter');
const { client } = require('../config/redis');
const logger = require('../utils/logger');
const jwt = require('jsonwebtoken');

function socketHandler(io) {
  // ── Authentication middleware ─────────────────────────────────────────────
  // Every WebSocket connection must present a valid JWT.
  // Clients send it via: socket = io(url, { auth: { token: accessToken } })
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Allow mock tokens in development (mirrors HTTP auth.js behaviour)
      if (process.env.NODE_ENV === 'development' && token.startsWith('mock-')) {
        socket.user = {
          id: token.includes('employee') ? 'mock-employee-id' : 'mock-user-id',
          role: token.includes('employee') ? 'employee' : 'master',
          orgId: 'ORG-001'
        };
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (_err) {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Redis adapter for scaling ─────────────────────────────────────────────
  if (client.isOpen) {
    const pubClient = client.duplicate();
    const subClient = client.duplicate();

    Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.io Redis Adapter integrated');
    }).catch(err => {
      logger.error('Socket.io Redis Adapter failed:', err);
    });
  }

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} user=${socket.user?.userId || socket.user?.id}`);

    // Users can only join their own org's room — prevents cross-org data leakage
    socket.on('join_org', (orgId) => {
      const userOrgId = socket.user?.orgId;
      if (!userOrgId || orgId !== userOrgId) {
        socket.emit('error', { message: 'Forbidden: cannot join another org room' });
        return;
      }
      socket.join(`org_${orgId}`);
    });

    // Users can join site rooms within their org
    socket.on('join_site', (siteId) => {
      if (!socket.user?.orgId) {
        socket.emit('error', { message: 'Forbidden' });
        return;
      }
      socket.join(`site_${siteId}`);
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  // Emit helpers
  io.emitToOrg = (orgId, event, data) => io.to(`org_${orgId}`).emit(event, data);
  io.emitToSite = (siteId, event, data) => io.to(`site_${siteId}`).emit(event, data);
}

module.exports = { socketHandler };
