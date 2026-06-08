process.env.NODE_ENV='test';
try {
  const mod = require('./src/routes/payroll.routes');
  console.log('exports type:', typeof mod);
  console.log('has createRouter:', !!mod.createRouter);
} catch (e) {
  console.error('require error:', e && e.stack);
  process.exit(1);
}
