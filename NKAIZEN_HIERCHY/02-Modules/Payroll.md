---
tags: [module]
---

# Payroll Module

## Purpose

Processes Indian statutory payroll for all employees. Computes PF, ESI, LWF, PT, and TDS. Stores finalized runs in PostgreSQL for immutability.

## Key Features

- Monthly payroll computation
- Indian statutory deductions (PF, ESI, LWF, PT, TDS)
- Payslip generation
- PostgreSQL-backed payroll register (immutable after lock)
- Bulk processing support

## Statutory Components

| Component | Employee | Employer | Cap |
|-----------|----------|----------|-----|
| **PF** | 12% of Basic | 12% of Basic | ₹15,000 wage ceiling |
| **ESI** | 0.75% of Gross | 3.25% of Gross | ₹21,000 wage ceiling |
| **LWF** | State-specific | State-specific | MH, KA, TN, DL |
| **TDS** | Per FY2026-27 new regime | — | ₹75k std deduction |
| **PT** | State-specific | — | Per state slab |

## TDS Rules (FY2026-27 New Regime)

- Standard deduction: ₹75,000
- Rebate u/s 87A: Up to ₹25,000 for income ≤ ₹7 lakh
- Surcharge: As applicable
- Cess: 4% on income tax + surcharge

## Architecture Note

The payroll router uses a **factory pattern** (`createRouter()`):
- Enables dependency injection for testing
- In `NODE_ENV=test`, `app.js` mounts a no-op middleware instead of real payroll routes
- Test files must create their own router instances

## Storage

- **PostgreSQL** `PayrollRegister` table — stores finalized payroll runs
- Once locked: immutable (no updates allowed)
- Audit trail via PostgreSQL `audit_logs`

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/payroll/run` | Initiate payroll run for period |
| GET | `/api/v1/payroll/runs` | List payroll runs |
| GET | `/api/v1/payroll/runs/:id` | Get run details |
| POST | `/api/v1/payroll/runs/:id/lock` | Lock and finalize run |
| GET | `/api/v1/payroll/payslips/:empId` | Get employee payslips |

## Related

- [[../07-Payroll-Engine/Indian Statutory Calculations]] — deep-dive on the engine
- [[../06-Database/PostgreSQL Schema]] — PayrollRegister schema

[[Modules|← Modules]]
