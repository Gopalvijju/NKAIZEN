process.env.NODE_ENV='test';
const express = require('express');
const request = require('supertest');
console.log('DEBUG-RUN: before require createRouter');
const { createRouter } = require('./src/routes/payroll.routes');
console.log('DEBUG-RUN: after require createRouter');

const mockAuth = {
  authenticate: (req, res, next) => { console.log('DEBUG-RUN: auth.authenticate'); req.user = { _id: 'user123', role: 'hr_mgr' }; req.orgId = 'ORG-001'; next(); },
  authorize: () => (req, res, next) => { console.log('DEBUG-RUN: auth.authorize'); next(); },
  orgIsolation: (req, res, next) => { console.log('DEBUG-RUN: auth.orgIsolation'); next(); }
};
const mockEngine = { runPayroll: () => { console.log('DEBUG-RUN: payrollEngine.runPayroll called'); return Promise.resolve({ processed: 1 }); }, getPayrollSummary: () => Promise.resolve({}) };

const app = express();
app.use(express.json());
console.log('DEBUG-RUN: before createRouter call');
app.use('/api/v1/payroll', createRouter({ payrollEngine: mockEngine, auth: mockAuth, PayrollRegister: {} }));
console.log('DEBUG-RUN: after createRouter call');

let tick = 0;
const interval = setInterval(() => { tick++; if (tick % 5 === 0) console.log('DEBUG-RUN: still waiting...'); if (tick>40) { console.log('DEBUG-RUN: giving up'); process.exit(1); } }, 1000);

console.log('DEBUG-RUN: before request');
request(app)
  .post('/api/v1/payroll/run')
  .send({ month: '2026-05-01' })
  .set('Accept', 'application/json')
  .then(res => { clearInterval(interval); console.log('DEBUG RESPONSE STATUS', res.status); console.log('BODY', res.body); process.exit(0); })
  .catch(err => { clearInterval(interval); console.error('DEBUG ERROR', err && err.stack); process.exit(1); });
