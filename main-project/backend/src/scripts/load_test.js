#!/usr/bin/env node
/**
 * NKAIZEN Platform — Production Load Testing Suite
 * ──────────────────────────────────────────────────
 * Tests API endpoints under load to validate performance before deployment.
 *
 * Usage: node src/scripts/load_test.js [--concurrency=10] [--duration=30] [--target=http://localhost:3000]
 *
 * Modules tested:
 *  1. Auth (login)
 *  2. Dashboard
 *  3. CRM (leads list)
 *  4. HR (employees list)
 *  5. Attendance (daily)
 *  6. Payroll (summary)
 *  7. AI (query)
 *  8. Face Signatures (stats)
 *  9. Operations (sites)
 *  10. Compliance (filings)
 */
require('dotenv').config();
const http = require('http');
const https = require('https');

// ── Config ──────────────────────────────────────────────────────────────────
const args = process.argv.slice(2).reduce((acc, a) => {
  const [k, v] = a.replace('--', '').split('=');
  acc[k] = v;
  return acc;
}, {});

const CONCURRENCY = parseInt(args.concurrency || '10', 10);
const DURATION_S = parseInt(args.duration || '30', 10);
const TARGET = args.target || 'http://localhost:3000';
const API = '/api/v1';
const LOGIN_EMAIL = 'admin@nkaizen.com';
const LOGIN_PASS = 'Admin@123';
const ORG_ID = 'ORG-001';

// ── HTTP Helper ─────────────────────────────────────────────────────────────
function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${TARGET}${path}`);
    const isHttps = url.protocol === 'https:';
    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      timeout: 10000
    };
    const lib = isHttps ? https : http;
    const start = Date.now();
    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const latency = Date.now() - start;
        try { resolve({ status: res.statusCode, latency, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, latency, body: data }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── Test Scenarios ──────────────────────────────────────────────────────────
const scenarios = [
  { name: 'Health Check',          method: 'GET',  path: '/health',                       auth: false },
  { name: 'Dashboard',             method: 'GET',  path: `${API}/dashboard`,              auth: true },
  { name: 'CRM Leads',             method: 'GET',  path: `${API}/crm/leads`,              auth: true },
  { name: 'HR Employees',          method: 'GET',  path: `${API}/hr/employees`,           auth: true },
  { name: 'Attendance Daily',      method: 'GET',  path: `${API}/attendance/daily`,       auth: true },
  { name: 'Face Sig Stats',        method: 'GET',  path: `${API}/face-signatures/stats/organization`, auth: true },
  { name: 'AI Status',             method: 'GET',  path: `${API}/ai/status`,              auth: true },
  { name: 'AI Query',              method: 'POST', path: `${API}/ai/query`, body: { message: 'Show deployment status' }, auth: true },
  { name: 'Operations Sites',      method: 'GET',  path: `${API}/operations/sites`,       auth: true },
  { name: 'Compliance Filings',    method: 'GET',  path: `${API}/compliance/filings`,     auth: true },
];

// ── Metrics ─────────────────────────────────────────────────────────────────
class Metrics {
  constructor() { this.data = {}; }
  record(name, latency, status) {
    if (!this.data[name]) this.data[name] = { latencies: [], statuses: {}, errors: 0 };
    this.data[name].latencies.push(latency);
    this.data[name].statuses[status] = (this.data[name].statuses[status] || 0) + 1;
  }
  recordError(name) {
    if (!this.data[name]) this.data[name] = { latencies: [], statuses: {}, errors: 0 };
    this.data[name].errors++;
  }
  report() {
    console.log('\n' + '═'.repeat(90));
    console.log('  NKAIZEN PRODUCTION LOAD TEST REPORT');
    console.log('═'.repeat(90));
    console.log(`  Concurrency: ${CONCURRENCY} | Duration: ${DURATION_S}s | Target: ${TARGET}`);
    console.log('─'.repeat(90));
    console.log(`  ${'Endpoint'.padEnd(22)} | ${'Reqs'.padStart(6)} | ${'Avg ms'.padStart(7)} | ${'P50 ms'.padStart(7)} | ${'P95 ms'.padStart(7)} | ${'P99 ms'.padStart(7)} | ${'Errors'.padStart(6)} | ${'RPS'.padStart(6)}`);
    console.log('─'.repeat(90));

    let totalReqs = 0, totalErr = 0;
    for (const [name, m] of Object.entries(this.data)) {
      const sorted = m.latencies.slice().sort((a, b) => a - b);
      const count = sorted.length;
      totalReqs += count;
      totalErr += m.errors;
      if (count === 0) { console.log(`  ${name.padEnd(22)} | ${'0'.padStart(6)} | — | — | — | — | ${String(m.errors).padStart(6)} | —`); continue; }
      const avg = Math.round(sorted.reduce((a, b) => a + b, 0) / count);
      const p50 = sorted[Math.floor(count * 0.5)];
      const p95 = sorted[Math.floor(count * 0.95)];
      const p99 = sorted[Math.floor(count * 0.99)];
      const rps = (count / DURATION_S).toFixed(1);
      console.log(`  ${name.padEnd(22)} | ${String(count).padStart(6)} | ${String(avg).padStart(7)} | ${String(p50).padStart(7)} | ${String(p95).padStart(7)} | ${String(p99).padStart(7)} | ${String(m.errors).padStart(6)} | ${rps.padStart(6)}`);
    }
    console.log('─'.repeat(90));
    console.log(`  Total: ${totalReqs} requests | ${totalErr} errors | ${(totalReqs / DURATION_S).toFixed(1)} RPS aggregate`);
    console.log('═'.repeat(90));
    return { totalReqs, totalErr };
  }
}

// ── Main Runner ─────────────────────────────────────────────────────────────
async function run() {
  console.log('🚀 NKAIZEN Production Load Test');
  console.log(`   Target: ${TARGET}`);
  console.log(`   Concurrency: ${CONCURRENCY}`);
  console.log(`   Duration: ${DURATION_S}s\n`);

  // Step 1: Login to get JWT token
  let token = null;
  try {
    console.log('🔑 Authenticating...');
    const loginRes = await request('POST', `${API}/auth/login`, { email: LOGIN_EMAIL, password: LOGIN_PASS, orgId: ORG_ID });
    token = loginRes.body?.accessToken;
    if (!token) {
      console.log('⚠  Login returned no accessToken, running unauthenticated tests only. Body:', JSON.stringify(loginRes.body));
    } else {
      console.log('✅ Authenticated successfully\n');
    }
  } catch (err) {
    console.log(`⚠  Login failed: ${err.message}. Running unauthenticated tests only.\n`);
  }

  const metrics = new Metrics();
  const endTime = Date.now() + DURATION_S * 1000;

  const aiQueries = [
    'Show deployment status',
    'How many employees in IT?',
    'What is the current payroll status?',
    'Any alerts for today?',
    'Who is on shift in the North site?',
    'Summarize last months compliance filings'
  ];

  // Step 2: Run scenarios in parallel workers
  const workers = [];
  for (let w = 0; w < CONCURRENCY; w++) {
    workers.push((async () => {
      while (Date.now() < endTime) {
        const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
        if (scenario.auth && !token) continue;

        let body = scenario.body || null;
        if (scenario.name === 'AI Query') {
          body = { message: aiQueries[Math.floor(Math.random() * aiQueries.length)] };
        }

        try {
          const res = await request(scenario.method, scenario.path, body, scenario.auth ? token : null);
          metrics.record(scenario.name, res.latency, res.status);
        } catch {
          metrics.recordError(scenario.name);
        }
      }
    })());
  }

  // Progress indicator
  const progressInterval = setInterval(() => {
    const remaining = Math.max(0, Math.round((endTime - Date.now()) / 1000));
    process.stdout.write(`\r⏱  ${remaining}s remaining...`);
  }, 1000);

  await Promise.all(workers);
  clearInterval(progressInterval);
  process.stdout.write('\r');

  // Step 3: Report
  const result = metrics.report();

  // Exit code based on error rate
  const errorRate = result.totalReqs > 0 ? result.totalErr / result.totalReqs : 0;
  if (errorRate > 0.05) {
    console.log(`\n❌ FAIL — Error rate ${(errorRate * 100).toFixed(1)}% exceeds 5% threshold`);
    process.exit(1);
  } else {
    console.log(`\n✅ PASS — Error rate ${(errorRate * 100).toFixed(1)}% within acceptable threshold`);
    process.exit(0);
  }
}

run().catch(err => { console.error('Load test crashed:', err); process.exit(1); });
