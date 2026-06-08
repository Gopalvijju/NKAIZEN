const crypto = require('crypto');

const ALG = 'aes-256-gcm';
const KEY = () => {
  const k = process.env.ENCRYPTION_KEY || '';
  if (k.length !== 64) throw new Error('ENCRYPTION_KEY must be 64 hex chars (32 bytes)');
  return Buffer.from(k, 'hex');
};

function encryptString(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALG, KEY(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString('hex'), enc.toString('hex'), tag.toString('hex')].join(':');
}

function decryptString(stored) {
  const parts = stored.split(':');
  if (parts.length !== 3 || !parts.every(p => p)) throw new Error('Invalid cipher format: expected "iv:enc:tag"');
  const [ivHex, encHex, tagHex] = parts;
  const decipher = crypto.createDecipheriv(ALG, KEY(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
}

module.exports = { encryptString, decryptString };
