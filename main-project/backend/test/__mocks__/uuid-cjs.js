'use strict';
/**
 * CJS shim for uuid — used by Jest only.
 *
 * uuid@11+ is pure ESM ("type": "module") which Jest 29 cannot require()
 * without experimental --experimental-vm-modules.  We map the `uuid` module
 * name to this shim via `moduleNameMapper` in jest.config.js so every
 * require('uuid') inside test code (and transitive deps like exceljs) gets a
 * synchronous CJS-compatible implementation backed by Node's built-in
 * crypto.randomUUID() — available since Node 14.17.
 *
 * This is a TEST-ONLY file.  Production code runs on Node 22 which can
 * natively require() pure-ESM packages via the loader hook introduced in v22.
 */
const crypto = require('crypto');

module.exports = {
  v4: () => crypto.randomUUID(),
  v1: () => crypto.randomUUID(), // uuid v1 → use v4-equivalent for test purposes
  v3: () => crypto.randomUUID(),
  v5: () => crypto.randomUUID(),
  NIL: '00000000-0000-0000-0000-000000000000',
  validate: (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str),
  version: (uuid) => parseInt(uuid.charAt(14), 16),
};
