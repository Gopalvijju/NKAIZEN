---
tags: [module]
---

# HR Module

## Purpose

Manages the full employee lifecycle — onboarding, attendance, leave, documents, and offboarding — for both IT and Non-IT divisions.

## Key Features

- Employee creation with auto-login credential generation
- Attendance tracking (with face-scan integration)
- Leave management
- Document storage (Aadhaar, PAN, contracts)
- Employee portal (ESS at `/me`)

## Employee Auto-Login Flow

When `POST /hr/employees` is called:

1. A `User` account is auto-created in MongoDB
2. Login email: `{empCode}@{orgId}.nkaizen.local` (or provided email)
3. Temp password: `Welcome@{last4ofPhone}`
4. `mustChangePassword: true` → frontend redirects to `/change-password`
5. Response includes `loginCredentials: { email, tempPassword }`

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/hr/employees` | List employees (paginated, filterable) |
| POST | `/api/v1/hr/employees` | Create employee + auto-create User |
| GET | `/api/v1/hr/employees/:id` | Get employee detail |
| PUT | `/api/v1/hr/employees/:id` | Update employee |
| DELETE | `/api/v1/hr/employees/:id` | Soft-delete employee |
| POST | `/api/v1/hr/attendance` | Log attendance |
| GET | `/api/v1/hr/attendance` | Get attendance records |
| POST | `/api/v1/hr/leave` | Apply for leave |
| GET | `/api/v1/me/*` | Employee self-service endpoints |

## Roles with Access

`hr_mgr`, `admin`, `super_admin`, `master` — plus employees for their own `/me` data.

## Frontend

- `features/hr/` — HR management views
- `features/me/` — Employee self-service (accessible to any authenticated user)
- Component: `features/hr/hr.component.ts` (inline template)
- Service: `core/services/hr.service.ts`

## Related

- [[Payroll]] — payroll runs use employee data
- [[../08-Auth-RBAC/Authentication Flow]] — auto-login credential flow
- [[Employee Self-Service]] — ESS portal

[[Modules|← Modules]]
