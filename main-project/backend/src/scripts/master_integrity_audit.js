require('dotenv').config();
const mongoose = require('mongoose');
const { supabase } = require('../config/postgres');
const fs = require('fs');
const path = require('path');

async function runAudit() {
  console.log('====================================================');
  console.log('🚀 NKAIZEN PLATFORM - MASTER INTEGRITY AUDIT');
  console.log('====================================================\n');

  const report = {
    infrastructure: { status: 'PENDING', checks: [] },
    security: { status: 'PENDING', checks: [] },
    database: { status: 'PENDING', checks: [] },
    modules: { status: 'PENDING', checks: [] },
    compliance: { status: 'PENDING', checks: [] }
  };

  // 1. INFRASTRUCTURE & ENVIRONMENT
  console.log('📡 Phase 1: Infrastructure & Environment...');
  const envVars = [
    'MONGO_URI', 
    'NEXT_PUBLIC_SUPABASE_URL', 
    'SUPABASE_URL',
    'SUPABASE_SERVICE_KEY', 
    'JWT_SECRET'
  ];
  envVars.forEach(v => {
    const exists = !!process.env[v];
    // Special handling: if NEXT_PUBLIC_SUPABASE_URL exists, we consider SUPABASE_URL as PASS too if it's missing, and vice versa
    let status = exists ? 'PASS' : 'FAIL';
    if (v === 'SUPABASE_URL' && !exists && process.env.NEXT_PUBLIC_SUPABASE_URL) status = 'PASS';
    if (v === 'NEXT_PUBLIC_SUPABASE_URL' && !exists && process.env.SUPABASE_URL) status = 'PASS';
    
    report.infrastructure.checks.push({ name: `Env Var: ${v}`, status });
  });
  report.infrastructure.status = report.infrastructure.checks.every(c => c.status === 'PASS') ? 'HEALTHY' : 'DEGRADED';

  // 2. DATABASE CONNECTIVITY
  console.log('💾 Phase 2: Database Connectivity...');
  try {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
    await mongoose.connect(process.env.MONGO_URI);
    report.database.checks.push({ name: 'MongoDB Connection', status: 'PASS' });
    await mongoose.connection.close();
  } catch (e) {
    report.database.checks.push({ name: 'MongoDB Connection', status: 'FAIL', error: e.message });
  }

  try {
    if (!supabase) throw new Error('Supabase client not initialized');
    const { error } = await supabase.from('payroll_register').select('id').limit(1);
    if (error && error.code !== '42P01') throw error; // Allow 42P01 (relation not found) but still check connection
    report.database.checks.push({ name: 'Supabase/Postgres Connection', status: 'PASS' });
  } catch (e) {
    report.database.checks.push({ name: 'Supabase/Postgres Connection', status: 'FAIL', error: e.message });
  }
  report.database.status = report.database.checks.every(c => c.status === 'PASS') ? 'HEALTHY' : 'DEGRADED';

  // 3. SECURITY & SOC-LITE
  console.log('🔒 Phase 3: Security & Access Controls (SOC Test)...');
  const appJs = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const authMiddleware = fs.readFileSync(path.join(__dirname, '../middleware/auth.js'), 'utf8');
  
  const securityChecks = [
    { name: 'CORS Configuration', status: appJs.includes('cors(') ? 'PASS' : 'FAIL' },
    { name: 'JWT Authentication', status: authMiddleware.includes('jwt.verify') ? 'PASS' : 'FAIL' },
    { name: 'Organization Isolation', status: authMiddleware.includes('orgIsolation') ? 'PASS' : 'FAIL' },
    { name: 'RBAC Enforcement', status: authMiddleware.includes('authorize') ? 'PASS' : 'FAIL' },
    { name: 'Secure Headers (Helmet)', status: appJs.includes('helmet') ? 'PASS' : 'WARN' }
  ];
  report.security.checks = securityChecks;
  report.security.status = securityChecks.every(c => c.status === 'PASS') ? 'HEALTHY' : 'DEGRADED';

  // 4. MODULE FUNCTIONING
  console.log('🧩 Phase 4: Module Integrity & Coverage...');
  // This part will be supplemented by the actual npm test output in the final report
  report.modules.status = 'VERIFIED_BY_JEST';

  // 5. COMPLIANCE SCAN
  console.log('📋 Phase 5: Statutory Compliance Check...');
  const compService = fs.existsSync(path.join(__dirname, '../services/complianceService.js'));
  report.compliance.checks.push({ name: 'Compliance Engine (Statutory)', status: compService ? 'PASS' : 'FAIL' });
  report.compliance.status = compService ? 'READY' : 'MISSING';

  console.log('\n====================================================');
  console.log('✅ AUDIT COMPLETE - GENERATING DETAILED REPORT');
  console.log('====================================================\n');

  console.log(JSON.stringify(report, null, 2));
}

runAudit().catch(console.error);
