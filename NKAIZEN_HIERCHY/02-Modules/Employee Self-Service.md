---
tags: [module]
---

# Employee Self-Service (ESS / Me)

## Purpose

Gives every employee access to their own data — pay slips, leave balance, profile, documents — without requiring HR module access.

## Key Rules

- Mounted at `/me` (frontend) and `/api/v1/me/*` (API)
- Accessible to **any authenticated user** regardless of role
- Employee can only see/edit their own data
- No admin controls in this module

## Features

| Feature | Path | Description |
|---------|------|-------------|
| Profile | `/me` | View and edit personal details |
| Pay Slips | `/me/payslips` | Download monthly pay slips |
| Leave | `/me/leave` | Check balance + apply for leave |
| Attendance | `/me/attendance` | View own attendance log |
| Documents | `/me/documents` | Upload/view personal documents |
| Change Password | `/change-password` | Mandatory on first login |

## First-Login Flow

```
Employee gets Welcome@ temp password
    → Logs in
    → mustChangePassword: true detected
    → Redirected to /change-password
    → After reset, goes to /me dashboard
```

## Frontend

- `features/me/` — self-contained module
- Route: `/me` (lazy-loaded)
- Service: reuses `core/services/hr.service.ts` with employee-scoped calls

[[Modules|← Modules]] | [[HR|← HR Module]]
