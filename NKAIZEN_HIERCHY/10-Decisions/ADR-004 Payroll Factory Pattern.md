---
tags: [adr, backend, testing, payroll]
status: accepted
---

# ADR-004: Payroll Router Factory Pattern

**Status**: Accepted  
**Relates to**: [[../07-Payroll-Engine/Payroll Engine]], [[../05-Backend/Services]]

## Context

The payroll router (`src/routes/payroll.routes.js`) has complex dependencies — it instantiates the `PayrollEngine` at startup, which connects to PostgreSQL and initialises state. This caused problems in tests:

- Tests importing `app.js` would trigger payroll router initialisation
- This failed in `NODE_ENV=test` because no PostgreSQL connection existed
- Jest module isolation was difficult

## Decision

Implement the payroll router using a **factory function** (`createRouter()`):

```javascript
// payroll.routes.js
function createRouter(deps = {}) {
  const engine = deps.payrollEngine || new PayrollEngine()
  const router = express.Router()
  // ... route definitions using `engine`
  return router
}
module.exports = { createRouter }
```

In `app.js`:
```javascript
if (NODE_ENV === 'test') {
  app.use('/api/v1/payroll', (req, res) => res.status(204).send())  // no-op
} else {
  app.use('/api/v1/payroll', createRouter())
}
```

In tests:
```javascript
const { createRouter } = require('../src/routes/payroll.routes')
const router = createRouter({ payrollEngine: mockEngine })
```

## Rationale

| Approach | Problem |
|----------|---------|
| Import router directly | Triggers DB connection at import time |
| Mock the entire module | Fragile; loses route logic |
| No-op in test + DI factory | Clean separation; routes are testable ✅ |

## Consequences

- All payroll tests must use `createRouter()` with injected dependencies
- `app.js` has an explicit `NODE_ENV=test` branch — this is intentional
- New payroll-adjacent routes should follow the same factory pattern

[[Decisions|← Decisions]]
