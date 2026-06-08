---
tags: [backend, structure]
---

# App Structure

## Entry Point: `src/app.js`

The Express app bootstraps in this order:

```javascript
1. Create Express app
2. Apply Helmet (security headers)
3. Apply CORS
4. Apply rate limiter
5. Connect MongoDB (optional in dev)
6. Mount mockData middleware at app.use(API_PREFIX, mockData)   // ← before real routes
7. Mount auth middleware
8. Register route modules (hr, crm, payroll, ops, fleet, ...)
9. Mount global error handler
10. Start HTTP server + attach Socket.IO
```

## Directory Map

```
src/
├── app.js                          ← entry point
├── config/
│   ├── mongodb.js                  ← Mongoose connection
│   ├── postgres.js                 ← Supabase/pg connection
│   └── roles.config.js             ← role levels + MODULE_PERMISSIONS
├── middleware/
│   ├── auth.js                     ← JWT + mock bypass
│   ├── mockData.js                 ← offline dev data (CRITICAL)
│   └── errorHandler.js             ← global error catcher
├── models/                         ← Mongoose schemas (see [[../06-Database/MongoDB Models]])
│   ├── Employee.model.js
│   ├── Organization.model.js
│   ├── User.model.js
│   ├── UserAudit.model.js
│   └── ...
├── routes/                         ← Express routers
│   ├── auth.routes.js
│   ├── hr.routes.js
│   ├── crm.routes.js
│   ├── payroll.routes.js           ← factory pattern: createRouter()
│   ├── ops.routes.js
│   └── user.routes.js
├── controllers/                    ← thin request handlers
├── services/
│   └── payrollEngine.js            ← Indian statutory payroll logic
└── database/
    ├── seedUsers.js
    ├── migrate.js
    └── postgres.models.js          ← PostgreSQL table definitions
```

## Test Environment Behaviour

When `NODE_ENV=test`:
- `app.js` mounts a **no-op middleware** instead of the real payroll router
- Test files import `createRouter()` directly and inject mocked dependencies
- All DB calls are mocked with `jest.mock()`

[[Backend|← Backend]] | [[../01-Architecture/Request Lifecycle|← Request Lifecycle]]
