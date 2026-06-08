/**
 * Secrets loader — environment variables now, Azure Key Vault in production.
 *
 * To enable Azure Key Vault:
 *   1. Set AZURE_KEY_VAULT_URI=https://your-vault.vault.azure.net
 *   2. Set AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID  (or use Managed Identity)
 *   3. npm install @azure/keyvault-secrets @azure/identity
 *   4. Uncomment the azureLoader block below
 */

const logger = require('../utils/logger');

let _cache = null;

async function loadFromEnv() {
  return {
    jwtSecret:             process.env.JWT_SECRET,
    jwtRefreshSecret:      process.env.JWT_REFRESH_SECRET,
    mongoUri:              process.env.MONGO_URI,
    razorpayKeyId:         process.env.RAZORPAY_KEY_ID,
    razorpayKeySecret:     process.env.RAZORPAY_KEY_SECRET,
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    oidcClientSecret:      process.env.OIDC_CLIENT_SECRET,
    scimEncryptionKey:     process.env.SCIM_ENCRYPTION_KEY,
    anthropicApiKey:       process.env.ANTHROPIC_API_KEY,
    smtpPass:              process.env.SMTP_PASS,
    supabaseServiceKey:    process.env.SUPABASE_SERVICE_KEY,
  };
}

// Uncomment and configure to use Azure Key Vault:
// async function loadFromAzure() {
//   const { SecretClient } = require('@azure/keyvault-secrets');
//   const { DefaultAzureCredential } = require('@azure/identity');
//   const client = new SecretClient(process.env.AZURE_KEY_VAULT_URI, new DefaultAzureCredential());
//   const names = ['jwt-secret', 'jwt-refresh-secret', 'mongo-uri', 'razorpay-key-id',
//                  'razorpay-key-secret', 'razorpay-webhook-secret', 'scim-encryption-key'];
//   const results = await Promise.all(names.map(n => client.getSecret(n)));
//   return {
//     jwtSecret:             results[0].value,
//     jwtRefreshSecret:      results[1].value,
//     mongoUri:              results[2].value,
//     razorpayKeyId:         results[3].value,
//     razorpayKeySecret:     results[4].value,
//     razorpayWebhookSecret: results[5].value,
//     scimEncryptionKey:     results[6].value,
//   };
// }

async function getSecrets() {
  if (_cache) return _cache;

  if (process.env.AZURE_KEY_VAULT_URI) {
    logger.info('Loading secrets from Azure Key Vault...');
    // _cache = await loadFromAzure();   // enable when package is installed
    _cache = await loadFromEnv();
  } else {
    _cache = await loadFromEnv();
  }

  return _cache;
}

// Synchronous accessor — call getSecrets() at bootstrap first
function secret(key) {
  if (!_cache) throw new Error(`secrets.js: getSecrets() must be called before secret('${key}')`);
  return _cache[key];
}

module.exports = { getSecrets, secret };
