/**
 * Jest environment setup — runs before any test module is loaded.
 *
 * Forces NODE_ENV=test so that dev-only guards (mockData middleware,
 * rate-limiter bypass, etc.) are never active during the test suite.
 * This makes `npm test` safe to run even when the shell has
 * NODE_ENV=development set.
 */
process.env.NODE_ENV = 'test';
