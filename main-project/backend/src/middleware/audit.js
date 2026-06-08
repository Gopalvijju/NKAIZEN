const auditService = require('../services/auditService');

/**
 * Middleware to intercept and log sensitive Admin (Level 5) actions.
 * @param {string} module - The system module (e.g., 'PAYROLL', 'HR').
 * @param {string} action - Descriptive action name.
 */
const auditMiddleware = (module, action) => (req, res, next) => {
  // Only log mutations (POST, PUT, PATCH, DELETE) by high-level users
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.user?.role === 'super_admin') {
    const originalJson = res.json.bind(res);
    
    res.json = (body) => {
      // Record only on successful operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        auditService.record({
          userId: req.user.userId,
          orgId: req.user.orgId,
          action,
          module,
          details: {
            path: req.originalUrl,
            method: req.method,
            body: req.body,
            response: body
          },
          ip: req.ip || req.headers['x-forwarded-for'] || 'unknown'
        });
      }
      return originalJson(body);
    };
  }
  next();
};

module.exports = { auditMiddleware };
