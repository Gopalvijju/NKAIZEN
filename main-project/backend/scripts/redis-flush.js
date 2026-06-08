require('dotenv').config({ path: process.argv[2] });
const { createClient } = require('redis');
(async () => {
  const url = process.env.REDIS_URL;
  if (!url) { console.log('No REDIS_URL — nothing to flush'); process.exit(0); }
  const c = createClient({ url, socket: { connectTimeout: 5000 } });
  c.on('error', () => {});
  try {
    await c.connect();
    const keys = await c.keys('*');
    if (keys.length) await c.del(keys);
    console.log(`✅ Flushed ${keys.length} Redis keys`);
    await c.quit();
  } catch (e) {
    console.log(`⚠️  Redis flush skipped — ${e.code || e.message}`);
  }
})();
