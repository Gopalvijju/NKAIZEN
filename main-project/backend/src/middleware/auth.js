const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const logger = require('../utils/logger');
const { ROLE_LEVELS, MODULE_PERMISSIONS } = require('../config/roles.config');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization') || req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Authentication header' });
    }

    const token = authHeader.split(' ')[1];

    // Bypass for mock tokens in development mode only
    if (process.env.NODE_ENV === 'development' && token.startsWith('mock-')) {
      const isEmployee = token.includes('employee');
      req.user = {
        id: isEmployee ? 'mock-employee-id' : 'mock-user-id',
        role: isEmployee ? 'employee' : 'master',
        orgId: 'ORG-001',
        division: isEmployee ? 'NonIT' : 'Both'
      };
      req.orgId = 'ORG-001';
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Never log the decoded payload — it contains userId, role, orgId (PII)

    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    if (!user.isActive) {
      return res.status(401).json({ error: 'Account deactivated' });
    }

    req.user = user;
    req.orgId = user.orgId;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    logger.error('Auth middleware error:', { name: err.name, message: err.message });
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Missing Authentication header' });

    const superRoles = ['super_admin', 'master', 'admin'];
    if (!allowedRoles.includes(req.user.role) && !superRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

/**
 * Authorize based on Role Level (e.g., Level 2 allows 0, 1, and 2)
 */
const authorizeLevel = (minLevel) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Missing Authentication header' });

    const userLevel = ROLE_LEVELS[req.user.role] ?? 99;
    if (userLevel > minLevel) {
      return res.status(403).json({ error: `Insufficient access level. Required: Level ${minLevel}, Current: Level ${userLevel}` });
    }
    next();
  };
};

/**
 * Authorize based on Module Permissions
 */
const authorizeModule = (moduleName) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Missing Authentication header' });

    const allowedRoles = MODULE_PERMISSIONS[moduleName] || [];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access to ${moduleName} module denied for role ${req.user.role}` });
    }
    next();
  };
};

const authorizeDiv = (division) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Missing Authentication header' });

    const superRoles = ['super_admin', 'master', 'admin'];
    if (superRoles.includes(req.user.role) || req.user.division === 'Both') return next();

    if (req.user.division !== division) {
      return res.status(403).json({ error: `Access restricted to ${division} division` });
    }
    next();
  };
};

const orgIsolation = (req, res, next) => {
  if (req.body) req.body.orgId = req.orgId;
  if (req.query) req.query.orgId = req.orgId;
  next();
};

module.exports = {
  authenticate,
  authorize,
  authorizeLevel,
  authorizeModule,
  authorizeDiv,
  orgIsolation
};
