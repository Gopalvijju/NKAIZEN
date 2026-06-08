/**
 * NKAIZEN Platform — Jest Configuration
 *
 * Always runs with NODE_ENV=test so the mockData middleware and other
 * dev-only guards are never active during the test suite — regardless
 * of what NODE_ENV is set in the shell.
 *
 * Run modes:
 *   npm test             → full run with coverage report
 *   npx jest --no-coverage → fast run, no coverage
 *   npx jest --watch     → watch mode during development
 */

module.exports = {
  // ── Test environment ──────────────────────────────────────────────────────
  testEnvironment: 'node',

  // ── Force NODE_ENV=test regardless of shell environment ───────────────────
  // Prevents the mockData middleware from intercepting integration tests
  // when a developer runs npm test with NODE_ENV=development in scope.
  testEnvironmentOptions: {
    // Jest 29: tell the Node test environment to prefer CJS exports
    // from packages that ship both ESM and CJS (e.g. uuid@11+).
    // Without this, Jest can accidentally load the ESM entrypoint of a
    // transitive dependency and fail with "Unexpected token 'export'".
    customExportConditions: ['node', 'require', 'default'],
  },

  // ── Root & discovery ──────────────────────────────────────────────────────
  roots: ['<rootDir>/test'],
  testMatch: ['**/*.test.js'],

  // ── Setup: pin NODE_ENV before any test module loads ─────────────────────
  setupFiles: ['<rootDir>/test/jest.env.js'],

  // ── Coverage collection ───────────────────────────────────────────────────
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/database/migrations/**',
    '!src/scripts/**',
    '!src/server.js'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  // ── Coverage thresholds ───────────────────────────────────────────────────
  // Floors are set 3 pp below measured values so CI fails only on regressions.
  // Measured 2026-05-28: global stmts 44%, branches 29%, fns 28%, lines 45%
  // aiService: stmts 73%, branches 62%, fns 46%, lines 79%
  // payrollEngine: stmts 49%, branches 54%, fns 64%, lines 53%
  coverageThreshold: {
    global: {
      branches:   22,   // measured 29% — floor at 22%
      functions:  20,   // measured 28% — floor at 20%
      lines:      42,   // measured 44.87% — floor at 42%
      statements: 41    // measured 44% — floor at 41%
    },
    './src/services/payrollEngine.js': {
      branches:   50,
      functions:  58,
      lines:      48,
      statements: 44
    },
    './src/services/aiService.js': {
      branches:   62,   // measured 65% — floor at 62%
      functions:  40,   // measured 43% — floor at 40%
      lines:      76,   // measured 79% — floor at 76%
      statements: 70    // measured 73% — floor at 70%
    }
  },

  // ── Module resolution ─────────────────────────────────────────────────────
  moduleFileExtensions: ['js', 'json'],

  // ── ESM shim: uuid@11+ is pure-ESM; Jest 29 cannot require() it without
  //    experimental flags.  Map the package name to a CJS-compatible shim
  //    backed by crypto.randomUUID() so transitive deps (exceljs) work.
  moduleNameMapper: {
    '^uuid$': '<rootDir>/test/__mocks__/uuid-cjs.js',
  },

  // ── Paths excluded from coverage ──────────────────────────────────────────
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '/test/',
    '/coverage/'
  ],

  // ── Verbosity & output ────────────────────────────────────────────────────
  verbose: false,

  // ── Timeout ──────────────────────────────────────────────────────────────
  testTimeout: 10000,

  // ── Force exit ────────────────────────────────────────────────────────────
  forceExit: true,

  // ── Open handles detection ───────────────────────────────────────────────
  detectOpenHandles: false
};
