const logger = require('../utils/logger');

const cache = new Map();

/**
 * Simple in-memory cache middleware for enterprise performance hardening.
 * - Only caches successful (2xx) GET responses.
 * - Skips when no user is present (avoids caching anonymous 401 responses).
 * @param {number} durationInSeconds - Cache TTL.
 */
const cacheMiddleware = (durationInSeconds = 60) => (req, res, next) => {
  // Only cache GET requests
  if (req.method !== 'GET') return next();

  // Build a unique key. If no authenticated user yet, do not cache at all —
  // otherwise we risk caching 401s and serving them to authenticated callers.
  if (!req.user?.orgId) return next();
  const key = `${req.user.orgId}:${req.originalUrl || req.url}`;

  const cachedData = cache.get(key);
  if (cachedData && cachedData.expiry > Date.now()) {
    logger.info(`Cache hit: ${key}`);
    return res.json(cachedData.data);
  }

  // Intercept res.json; only cache 2xx payloads.
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      cache.set(key, { data, expiry: Date.now() + durationInSeconds * 1000 });
    }
    return originalJson(data);
  };

  next();
};

module.exports = { cacheMiddleware };
