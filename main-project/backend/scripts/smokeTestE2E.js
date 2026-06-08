/**
 * End-to-end smoke test — proves the full client→employee→payroll chain.
 *
 *   1. Register a new company          (POST /public/register)
 *   2. Verify email with OTP           (POST /public/verify-email → JWT)
 *   3. Add an employee (auto-login)    (POST /hr/employees → loginCredentials)
 *   4. Seed one month of attendance    (so payroll is non-zero)
 *   5. Run payroll for the new org     (POST /payroll/run)
 *   6. Confirm the employee was paid   (GET /payroll/summary)
 *
 * The OTP is set directly in the DB (email delivery is not what we're testing —
 * the module wiring is). Everything else goes through the real HTTP API.
 *
 * Run with the backend already up on :3000:  node scripts/smokeTestE2E.js
 */

require('dotenv').config();
const http = require('http');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const API = 'http://localhost:3000/api/v1';
const stamp = Date.now();
const ADMIN_EMAIL = `founder+${stamp}@smoketest.com`;

function req(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const u = new URL(API + path);
    const r = http.request({
      hostname: u.hostname, port: u.port, path: u.pathname + u.search, method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        let parsed; try { parsed = JSON.parse(d); } catch { parsed = d; }
        resolve({ status: res.statusCode, body: parsed });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

const ok = (c) => c >= 200 && c < 300;
const line = (n, msg, pass) => console.log(`${pass ? '✅' : '❌'} Step ${n}: ${msg}`);

(async () => {
  console.log('\n══════ NKAIZEN E2E SMOKE TEST ══════\n');
  await mongoose.connect(process.env.MONGO_URI);
  const User = require('../src/models/User.model');
  const Attendance = require('../src/models/Attendance.model');

  let failures = 0;

  // ── 1. Register a new company ─────────────────────────────────────────────
  const reg = await req('POST', '/public/register', {
    name: 'Smoke Founder', email: ADMIN_EMAIL, password: 'Founder@1234',
    mobile: '9000000001', companyName: `SmokeTest Co ${stamp}`
  });
  const orgId = reg.body.orgId;
  const pass1 = ok(reg.status) && !!orgId;
  line(1, `Register company → orgId=${orgId || 'NONE'} (http ${reg.status})`, pass1);
  if (!pass1) { failures++; throw new Error('Registration failed: ' + JSON.stringify(reg.body)); }

  // ── 2. Set a known OTP in DB, then verify email ───────────────────────────
  const otp = '246810';
  await User.updateOne(
    { email: ADMIN_EMAIL.toLowerCase() },
    { $set: { emailOtpHash: await bcrypt.hash(otp, 10), emailOtpExpiry: new Date(Date.now() + 15 * 60000) } }
  );
  const verify = await req('POST', '/public/verify-email', { email: ADMIN_EMAIL, otp });
  const token = verify.body.token;
  const pass2 = ok(verify.status) && !!token;
  line(2, `Verify email + issue JWT (http ${verify.status})`, pass2);
  if (!pass2) { failures++; throw new Error('Verify failed: ' + JSON.stringify(verify.body)); }

  // ── 3. Add an employee (auto-login credentials) ───────────────────────────
  const emp = await req('POST', '/hr/employees', {
    name: 'Ramesh Guard', phone: '9000000002',
    division: 'NonIT', sector: 'Security', designation: 'Security Guard',
    grade: 'G3', employmentType: 'permanent', joiningDate: '2026-01-01',
    ctc: 360000, basic: 13500
  }, token);
  const empId = emp.body.employee?._id || emp.body.employee?.id;
  const creds = emp.body.loginCredentials;
  const pass3 = ok(emp.status) && !!empId && !!creds;
  line(3, `Add employee → ${empId ? 'created' : 'FAILED'}, auto-login=${creds ? creds.email : 'none'} (http ${emp.status})`, pass3);
  if (!pass3) { failures++; console.log('   detail:', JSON.stringify(emp.body).slice(0, 200)); }

  // ── 4. Seed one month of attendance so payroll is non-zero ────────────────
  if (empId) {
    for (let d = 1; d <= 22; d++) {
      await Attendance.updateOne(
        { orgId, employeeId: empId, date: new Date(2026, 4, d) },
        { $set: { status: 'present' } }, { upsert: true }
      );
    }
    line(4, '22 present days seeded for the employee', true);
  } else { line(4, 'skipped (no employee)', false); failures++; }

  // ── 5. Run payroll for the new org ────────────────────────────────────────
  const run = await req('POST', '/payroll/run', { month: '2026-05', division: 'Both' }, token);
  const r = run.body.result || {};
  const pass5 = ok(run.status) && r.processed >= 1 && r.errors === 0;
  line(5, `Run payroll → processed=${r.processed}, errors=${r.errors}, gross=₹${r.totalGross} (http ${run.status})`, pass5);
  if (!pass5) failures++;

  // ── 6. Confirm via summary ────────────────────────────────────────────────
  const sum = await req('GET', '/payroll/summary?month=2026-05', null, token);
  const t = sum.body.summary?.totals || {};
  const pass6 = ok(sum.status) && (t.netPay > 0);
  line(6, `Summary → ${sum.body.summary?.total || 0} records, net=₹${t.netPay}, PF=₹${t.pfTotal} (http ${sum.status})`, pass6);
  if (!pass6) failures++;

  console.log(`\n══════ RESULT: ${failures === 0 ? '✅ ALL STEPS PASSED' : '❌ ' + failures + ' STEP(S) FAILED'} ══════\n`);
  console.log(`New tenant orgId: ${orgId}`);
  console.log(`Admin login:      ${ADMIN_EMAIL} / Founder@1234`);
  if (creds) console.log(`Employee login:   ${creds.email} / ${creds.tempPassword}`);

  await mongoose.disconnect();
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('\n❌ SMOKE TEST CRASHED:', e.message); process.exit(1); });
