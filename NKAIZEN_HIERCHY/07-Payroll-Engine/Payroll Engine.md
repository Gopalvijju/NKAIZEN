---
tags: [moc, payroll, engine]
aliases: [Payroll Engine Index]
---

# 💰 Payroll Engine

The most complex subsystem in NKAIZEN — a rules-based Indian statutory payroll calculator.

**Location:** `src/services/payrollEngine.js`

## Pages in this Section

- [[Indian Statutory Calculations]] — PF, ESI, LWF, PT, TDS — all rules in one place
- [[TDS Calculation]] — step-by-step FY2026-27 TDS with worked example
- [[LWF State Rules]] — Labour Welfare Fund by state + deduction months

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **PostgreSQL for payroll data** | ACID guarantees; financial records must not be lost |
| **Immutable after lock** | Prevents retroactive manipulation of payroll |
| **Factory pattern router** | Enables DI for unit tests (see [[../10-Decisions/ADR-004 Payroll Factory Pattern]]) |
| **FY-year aware TDS** | Slabs are year-specific — currently FY2026-27 |

## States Supported for LWF

Maharashtra (MH) · Karnataka (KA) · Tamil Nadu (TN) · Delhi (DL)

## Coverage Floor

`jest.config.js`: `payrollEngine.js` must have ≥ **50%** statement coverage (global floor is 40%).

[[HOME|← Home]]
