---
tags: [moc, api]
aliases: [API Index, API Reference]
---

# 🔌 API Reference

```
Dev:  http://localhost:3000/api/v1
Prod: https://api.nkaizen.com/api/v1
```

All endpoints require `Authorization: Bearer {token}` except `/auth/login` and `/auth/refresh`.  
**Dev shortcut:** `Bearer mock-token` bypasses JWT entirely.

## Pages in this Section

- [[Auth Endpoints]] — login, refresh, logout, change-password
- [[HR Endpoints]] — employees, attendance, leave
- [[Payroll Endpoints]] — runs, locking, payslips

## Endpoint Groups

| Group | Base Path | Detail Page |
|-------|-----------|-------------|
| Auth | `/auth` | [[Auth Endpoints]] |
| HR | `/hr` | [[HR Endpoints]] |
| CRM | `/crm` | *(inline in [[../02-Modules/CRM]])* |
| Payroll | `/payroll` | [[Payroll Endpoints]] |
| Operations | `/ops` | *(inline in [[../02-Modules/Operations]])* |
| Fleet | `/fleet` | *(inline in [[../02-Modules/Fleet]])* |
| Assets | `/assets` | *(inline in [[../02-Modules/Assets]])* |
| Me (ESS) | `/me` | *(inline in [[../02-Modules/Employee Self-Service]])* |

## Standard Response Shape

```json
// Success
{ "success": true, "data": { ... }, "message": "..." }

// Error
{ "success": false, "error": "...", "code": "ERROR_CODE" }

// Paginated list
{
  "success": true,
  "data": [ ... ],
  "pagination": { "page": 1, "limit": 20, "total": 150, "pages": 8 }
}
```

## Common HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error |
| 401 | Unauthenticated (bad/expired token) |
| 403 | Forbidden (role lacks permission) |
| 404 | Resource not found |
| 409 | Conflict (duplicate) |
| 500 | Server error |

[[HOME|← Home]]
