---
tags: [backend, services]
---

# Backend Services

## Payroll Engine — `src/services/payrollEngine.js`

The most complex service in the codebase. Computes Indian statutory payroll.

**Inputs:** Employee salary components (basic, HRA, allowances), employee state (for LWF/PT), payroll period.

**Output:** Deductions breakdown (PF, ESI, LWF, PT, TDS) + net pay.

See [[../07-Payroll-Engine/Payroll Engine]] for full details.

```javascript
// Usage pattern
const engine = new PayrollEngine({ period: '2026-05', orgId: 'ORG-001' })
const result = await engine.compute(employee)
// result: { gross, pf, esi, lwf, pt, tds, netPay, employerContributions }
```

**Testing:** Uses `createRouter()` factory so tests can inject a mock engine:
```javascript
const router = createRouter({ payrollEngine: mockEngine })
```

## Auth Service

Handles JWT operations. Not a separate file — embedded in `src/middleware/auth.js` and route controllers.

Key operations:
- `generateAccessToken(user)` → 15-min JWT
- `generateRefreshToken(user)` → 7-day JWT, stored server-side
- `verifyToken(token)` → decoded payload or throws

## Socket.IO Real-Time

Initialised in `app.js`:
```javascript
const io = new Server(httpServer, { cors: { origin: '*' } })
io.adapter(createAdapter(pubClient, subClient))  // Redis adapter
```

Events emitted by services:
- `attendance:update` — when a guard checks in/out
- `incident:new` — new incident reported at a site

[[Backend|← Backend]]
