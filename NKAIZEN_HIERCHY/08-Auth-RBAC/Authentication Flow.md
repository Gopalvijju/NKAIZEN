---
tags: [auth, security]
---

# Authentication Flow

## JWT Token Architecture

```
Login Request
    │
    ▼
POST /api/v1/auth/login
    │
    ▼
Verify credentials
    │
    ├── Success → Issue:
    │       access_token  (short-lived, e.g. 15 min)
    │       refresh_token (long-lived, e.g. 7 days)
    │
    └── Fail → 401 Unauthorized
```

## Token Refresh Flow

```
Access token expires (401)
    │
    ▼
POST /api/v1/auth/refresh
    Body: { refreshToken: "..." }
    │
    ▼
New access_token issued
```

## Dev Mode Bypass

In `NODE_ENV=development`:
```javascript
// Any token starting with 'mock-' is accepted
// No JWT verification performed
// Injected user: { role: 'master', orgId: 'ORG-001' }

// For employee-role testing:
Authorization: Bearer mock-token-employee-{empId}
// Injected user: { role: 'employee', orgId: 'ORG-001', empId: '...' }
```

## Password Rules

- Initial password format: `Welcome@{last4ofPhone}`
- `mustChangePassword: true` on first login
- Frontend intercepts this flag and redirects to `/change-password`

## Middleware: `src/middleware/auth.js`

1. Extract `Authorization: Bearer {token}` header
2. In dev + `mock-*` token → inject mock user, skip JWT
3. Otherwise: `jwt.verify(token, JWT_SECRET)`
4. Attach decoded user to `req.user`
5. Downstream middleware checks `req.user.role` against `MODULE_PERMISSIONS`

## Session Storage

- Access tokens: stored in Angular `localStorage` (via `core/services/auth.service.ts`)
- Refresh tokens: `httpOnly` cookie (XSS protection)
- Redis: session cache for multi-instance deployments

[[Auth & RBAC|← Auth & RBAC]]
