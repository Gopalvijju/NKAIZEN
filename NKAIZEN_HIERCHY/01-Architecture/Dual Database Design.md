---
tags: [architecture, database, adr]
see-also: "[[../10-Decisions/ADR-001 Dual Database]]"
---

# Dual Database Design

NKAIZEN uses two databases with a clear separation of concerns.

## Decision Boundary

| Store in **MongoDB** | Store in **PostgreSQL** |
|---------------------|------------------------|
| Operational documents | Financial/transactional records |
| Employees, Sites, Leads | PayrollRegister, Invoices |
| Incidents, Vehicles, Assets | Audit logs |
| Attendance records | Compliance filings |
| Flexible schema / evolving fields | Strong ACID guarantees needed |

## MongoDB (Mongoose)

- **Config**: `src/config/mongodb.js`
- **Models**: `src/models/` (Mongoose schemas)
- **Connection**: Standard Atlas URI or local; gracefully handles disconnect (mock data takes over)
- **Key collections**: Employees, Organizations, Sites, Leads, Incidents, Vehicles, Assets, Attendance

## PostgreSQL via Supabase

- **Config**: `src/config/postgres.js`
- **Models**: `src/database/postgres.models.js`
- **Key tables**:
  - `PayrollRegister` — finalized payroll runs, immutable after lock
  - `Invoices` — client billing
  - `audit_logs` — tamper-evident action log

## Redis

- **Purpose**: Session caching, Socket.IO scaling
- **Adapter**: `@socket.io/redis-adapter` for multi-instance real-time

## Connection States & Fallback

```
MongoDB connected     → real routes handle requests
MongoDB disconnected  → mockData middleware intercepts ALL requests
PostgreSQL            → always direct connection (no mock fallback)
Redis                 → optional; Socket.IO degrades to single-instance without it
```

[[Architecture|← Architecture]]
