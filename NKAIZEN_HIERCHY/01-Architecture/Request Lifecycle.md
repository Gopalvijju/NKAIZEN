---
tags: [architecture, request-flow]
---

# Request Lifecycle

Every API request flows through these layers in order:

```
Incoming Request
      │
      ▼
┌─────────────┐
│  CORS        │  Helmet security headers applied
│  Helmet      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Rate Limiter │  Prevents abuse; configurable per route
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│  mockData middleware            │  ← KEY: runs BEFORE real routes
│  (src/middleware/mockData.js)   │  Intercepts when MongoDB is disconnected
│                                 │  (mongoose.connection.readyState !== 1)
└──────┬──────────────────────────┘
       │  (if MongoDB connected → falls through)
       ▼
┌─────────────┐
│ auth         │  JWT verification
│ middleware   │  mock- tokens bypass in NODE_ENV=development
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Route       │  Express router matches path + method
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Controller  │  Validates input, calls service(s)
│  / Service   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Database    │  MongoDB (Mongoose) or PostgreSQL (Supabase)
└──────┬──────┘
       │
       ▼
   Response (JSON)
```

## Critical Rule: Mock Middleware Position

`mockData.js` is mounted at `app.use(API, ...)` **before** all real routes. This is intentional — it creates a fully functional offline dev experience. When adding new endpoints:

1. Add mock GET response to the `mockData` object
2. Add POST/PUT handler to the method-specific blocks
3. Restart backend (no hot reload for middleware)

## Auth Bypass in Dev

```javascript
// In NODE_ENV=development, any token starting with 'mock-' is accepted
// It injects a synthetic user: { role: 'master', orgId: 'ORG-001' }
// Use 'mock-token-employee-*' to get role: 'employee'
```

[[Architecture|← Architecture]]
