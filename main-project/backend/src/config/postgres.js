const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');

// Ensure WebSocket is available for Node <22 (CI uses Node 18)
if (typeof global.WebSocket === 'undefined') {
  try {
    // require ws if installed (devDependency) and set as global
     
    global.WebSocket = require('ws');
    logger.info('Polyfilled global.WebSocket using ws package');
  } catch (e) {
    logger.warn('ws module not available to polyfill WebSocket:', e.message);
  }
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let supabase = null;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false }
  });
}

// Dummy Sequelize instance to prevent app from crashing if imports aren't fully stripped
const sequelize = {
  authenticate: async () => {},
  sync: async () => {},
  define: () => ({})
};

async function connectPostgres() {
  try {
    if (!supabase) throw new Error('Supabase URL or Key not found in environment');
    // Test the connection via a quick health check query
    const { error } = await supabase.from('audit_logs').select('id').limit(1);
    if (error && error.code !== '42P01' && error.code !== 'PGRST205') throw error; // PGRST205 = relation does not exist
    logger.info('Supabase REST client connected successfully');
  } catch (err) {
    logger.warn('Supabase connection failed:', err.message);
    if (process.env.NODE_ENV !== 'production') {
      logger.info('Supabase is unavailable. System will run in degraded mode.');
    } else {
      throw err;
    }
  }
}

module.exports = { sequelize, supabase, connectPostgres };
