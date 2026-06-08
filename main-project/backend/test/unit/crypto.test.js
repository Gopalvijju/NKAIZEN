const { encryptString, decryptString } = require('../../src/utils/crypto');

describe('crypto util', () => {
  beforeAll(() => { process.env.ENCRYPTION_KEY = 'a'.repeat(64); }); // 32 bytes hex

  test('round-trips a string', () => {
    const cipher = encryptString('secret-api-key');
    expect(cipher).not.toBe('secret-api-key');
    expect(decryptString(cipher)).toBe('secret-api-key');
  });

  test('two encryptions of same value differ (random IV)', () => {
    const a = encryptString('hello');
    const b = encryptString('hello');
    expect(a).not.toBe(b);
  });
});
