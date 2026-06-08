---
tags: [frontend, angular, services]
---

# Frontend Services

## ApiService — The Foundation

`core/services/api.service.ts` is the **only** service that makes HTTP calls. All domain services delegate to it.

```typescript
// All API calls flow through here
// Reads environment.apiUrl for base URL
// Handles auth headers via interceptor
```

## Domain Services

| Service | File | Wraps |
|---------|------|-------|
| AuthService | `core/services/auth.service.ts` | Login, logout, token management |
| HrService | `core/services/hr.service.ts` | Employee, attendance, leave |
| CrmService | `core/services/crm.service.ts` | Leads, clients, contacts |
| PayrollService | `core/services/payroll.service.ts` | Payroll runs, payslips |
| OpsService | `core/services/ops.service.ts` | Sites, shifts, deployments |
| HelplineService | `core/services/helpline.service.ts` | Internal helpdesk |

## Interceptors

- **Auth interceptor** — adds `Authorization: Bearer {token}` to every outbound request
- **Error interceptor** — catches 401 → triggers token refresh; catches 403 → shows permission error

## Environment Config

```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api/v1'
}

// src/environments/environment.prod.ts  
export const environment = {
  production: true,
  apiUrl: 'https://api.nkaizen.com/api/v1'  // production URL
}
```

[[Frontend|← Frontend]]
