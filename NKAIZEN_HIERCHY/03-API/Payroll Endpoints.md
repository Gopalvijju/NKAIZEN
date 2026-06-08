---
tags: [api, payroll]
---

# Payroll Endpoints

Base: `/api/v1/payroll`  
Auth required: ✅ Bearer token  
Roles: `finance_mgr`, `hr_mgr`, `admin`, `super_admin`, `master`

---

## Payroll Runs

| Method | Path | Description |
|--------|------|-------------|
| POST | `/payroll/run` | Initiate payroll run for a period |
| GET | `/payroll/runs` | List payroll runs |
| GET | `/payroll/runs/:id` | Get run details + employee breakdown |
| POST | `/payroll/runs/:id/lock` | Lock and finalize run (immutable after this) |

**POST `/payroll/run`:**
```json
{
  "period": "2026-05",          // YYYY-MM
  "orgId": "ORG-001",
  "divisionFilter": "NonIT"     // optional: IT | NonIT | all
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "runId": "uuid",
    "period": "2026-05",
    "totalEmployees": 45,
    "totalGross": 2250000,
    "totalNetPay": 1987500,
    "status": "draft"
  }
}
```

---

## Payslips

| Method | Path | Description |
|--------|------|-------------|
| GET | `/payroll/payslips/:empId` | Get all payslips for employee |
| GET | `/payroll/payslips/:empId/:period` | Get specific month's payslip |

---

## ⚠️ Lock Warning

Once `POST /payroll/runs/:id/lock` is called:
- `status` changes to `locked`
- `locked_at` and `locked_by` are stamped in PostgreSQL
- The run **cannot be modified** — create a corrective run for errors

---

## Architecture Note

The payroll router uses a **factory pattern** — `createRouter()`. In `NODE_ENV=test`, `app.js` mounts a no-op. Test files must instantiate their own router via DI.

[[API|← API]]
