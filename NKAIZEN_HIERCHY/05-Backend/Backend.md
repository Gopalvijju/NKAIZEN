---
tags: [moc, backend]
aliases: [Backend Index]
---

# ⚙️ Backend

Node.js 20 + Express — `src/` directory inside `main-project/backend/`.

## Pages in this Section

- [[App Structure]] — full directory map, bootstrap order, test env behaviour
- [[Middleware Stack]] — Helmet → CORS → Rate Limit → Mock Data → Auth → Routes → Error Handler
- [[Services]] — payrollEngine, auth helpers, Socket.IO real-time

## Key Files at a Glance

| File | Purpose |
|------|---------|
| `src/app.js` | Bootstrap, middleware mount, route register |
| `src/middleware/mockData.js` | ⭐ Offline dev data — runs before auth |
| `src/middleware/auth.js` | JWT verify + mock-token bypass |
| `src/config/roles.config.js` | Role levels + MODULE_PERMISSIONS |
| `src/services/payrollEngine.js` | Indian statutory payroll |

## Test Structure

```
backend/test/
├── integration.hr.employee-portal.test.js
├── integration.*.test.js
└── unit/
    └── payrollEngine.test.js
```

All tests use `supertest` + `jest.mock()`. No real DB connections.  
Coverage floor: `payrollEngine.js` ≥ 50%, global ≥ 40%.

[[HOME|← Home]]
