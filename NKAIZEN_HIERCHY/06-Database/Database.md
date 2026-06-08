---
tags: [moc, database]
aliases: [Database Index]
---

# 🗄️ Database

NKAIZEN uses two databases with a clear separation of concerns. See [[../10-Decisions/ADR-001 Dual Database]] for the rationale.

## Pages in this Section

- [[MongoDB Models]] — Mongoose schemas, orgId scoping, soft-delete, timestamps
- [[PostgreSQL Schema]] — PayrollRegister, AuditLog, Invoices (Supabase)
- [[Redis Usage]] — session cache + Socket.IO adapter

## Decision Guide

| Scenario | Use |
|----------|-----|
| Operational documents (employees, sites, leads) | **MongoDB** |
| Financial records (payroll, invoices) | **PostgreSQL** |
| Audit trail | **PostgreSQL** |
| Schema still evolving / flexible | **MongoDB** |
| ACID transactions required | **PostgreSQL** |
| Session/cache/real-time | **Redis** |

[[HOME|← Home]]
