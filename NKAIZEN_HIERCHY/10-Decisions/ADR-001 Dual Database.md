---
tags: [adr, database, architecture]
---

# ADR-001: Dual Database Design

**Status**: Accepted  
**Date**: Project inception

## Context

NKAIZEN handles two fundamentally different types of data:
1. Operational documents (employees, sites, incidents) — flexible schema, read-heavy
2. Financial records (payroll, invoices) — rigid schema, must be auditable and immutable

## Decision

Use **two separate databases**:
- **MongoDB** for operational documents (flexible schema, easy horizontal scaling)
- **PostgreSQL via Supabase** for financial/transactional records (ACID, immutability, audit trail)

## Rationale

| Factor | MongoDB | PostgreSQL |
|--------|---------|------------|
| Schema flexibility | ✅ High | ❌ Rigid |
| ACID transactions | ⚠️ Limited | ✅ Full |
| Financial audit | ❌ Not ideal | ✅ Designed for it |
| Developer experience | ✅ JS-native (Mongoose) | ✅ Supabase SDK |

## Consequences

- Developers must know which DB to use for new entities
- Payroll finalization must write to PostgreSQL, not MongoDB
- Connection failure handling differs (MongoDB offline → mock data; PostgreSQL must be online)

[[Decisions|← Decisions]]
