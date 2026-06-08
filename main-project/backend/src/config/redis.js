const { createClient } = require('redis');
const logger = require('../utils/logger');

const client = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    // Stop trying after 10 attempts; back off up to 10s.
    reconnectStrategy: (retries) => {
      if (retries > 10) return false;
      return Math.min(retries * 1000, 10000);
    }
  }
});

// De-dupe Redis error spam — log the first occurrence of each error code, then
// suppress identical follow-ups (Upstash/cloud-Redis from a flaky network can
// emit identical ETIMEDOUT errors every 10 minutes forever).
const seenErrors = new Map(); // code → { count, lastLoggedAt }
const SUPPRESS_WINDOW_MS = 5 * 60 * 1000; // re-log at most once per 5 min per code

client.on('error', (err) => {
  const code = err.code || err.errno || 'UNKNOWN';
  const entry = seenErrors.get(code) || { count: 0, lastLoggedAt: 0 };
  entry.count += 1;
  const now = Date.now();
  if (now - entry.lastLoggedAt > SUPPRESS_WINDOW_MS) {
    const suffix = entry.count > 1 ? ` (×${entry.count} since last log)` : '';
    logger.error(`Redis error [${code}]: ${err.message}${suffix}`);
    entry.lastLoggedAt = now;
    entry.count = 0;
  }
  seenErrors.set(code, entry);
});

// Single "reconnecting" log per outage burst.
let reconnectingLogged = false;
client.on('reconnecting', () => {
  if (!reconnectingLogged) {
    logger.warn('Redis reconnecting…');
    reconnectingLogged = true;
  }
});
client.on('ready', () => {
  reconnectingLogged = false;
  seenErrors.clear();
  logger.info('Redis ready');
});

async function connectRedis() {
  try {
    await client.connect();
    logger.info('Redis connected');
  } catch (err) {
    logger.warn('Redis connection failed. Performance may be degraded, but system will continue.');
    if (process.env.NODE_ENV === 'production') throw err;
  }
}

async function setCache(key, value, ttlSeconds = 300) {
  if (!client.isOpen) return;
  await client.setEx(key, ttlSeconds, JSON.stringify(value));
}

async function getCache(key) {
  if (!client.isOpen) return null;
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
}

async function delCache(key) {
  if (!client.isOpen) return;
  await client.del(key);
}

/**
 * Flush all cached keys for this namespace. Used by maintenance scripts.
 * Returns the number of keys removed, or null if Redis isn't connected.
 */
async function flushAll() {
  if (!client.isOpen) return null;
  const keys = await client.keys('*');
  if (keys.length) await client.del(keys);
  return keys.length;
}

module.exports = { client, connectRedis, setCache, getCache, delCache, flushAll };
