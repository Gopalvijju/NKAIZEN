---
tags: [architecture, overview]
aliases: [System Design, Platform Overview]
---

# System Overview

## Platform Purpose

NKAIZEN manages both IT and Non-IT workforces for Indian staffing and facility management companies. A single platform covers:

- **IT Division** — Software/ITES employee management
- **Non-IT Division** — Security guards, facility staff, transport/drivers

## Component Map

```
┌──────────────────────────────────────────────────────────┐
│                    NKAIZEN Platform                       │
├────────────────────┬─────────────────────────────────────┤
│   Angular 17       │         Node.js / Express           │
│   (Frontend)       │         (Backend API)               │
│   localhost:4200   │         localhost:3000/api/v1        │
│                    │                                     │
│  ┌─────────────┐  │  ┌─────────────┬─────────────────┐  │
│  │ Feature     │  │  │  MongoDB    │  PostgreSQL      │  │
│  │ Modules     │◄─┼─►│  (Mongoose) │  (Supabase)      │  │
│  │ (lazy-load) │  │  │  Operational│  Financial/Audit │  │
│  └─────────────┘  │  └─────────────┴─────────────────┘  │
│  ┌─────────────┐  │  ┌─────────────────────────────────┐ │
│  │ Core/Shared │  │  │  Redis (Sessions + Socket.IO)   │ │
│  └─────────────┘  │  └─────────────────────────────────┘ │
└────────────────────┴─────────────────────────────────────┘
```

## Modules at a Glance

| Module | Division | Key Entities |
|--------|----------|-------------|
| CRM | Both | Leads, Clients, Contacts, Pipeline |
| HR | Both | Employees, Attendance, Leave, Documents |
| Payroll | Both | PayrollRegister, PF, ESI, TDS, LWF |
| Operations | Non-IT | Sites, Shifts, Deployment |
| Fleet | Non-IT | Vehicles, Trips, Maintenance |
| Assets | Both | Equipment, Assignment, Audit |
| Compliance | Both | Licenses, Statutory filings |
| ESS (Me) | Both | Employee self-service at `/me` |

## Cross-Cutting Concerns

- **Authentication** → [[../08-Auth-RBAC/Authentication Flow]]
- **Multi-tenancy** → `orgId` scoped on every MongoDB query
- **Audit logging** → PostgreSQL `audit_logs` table
- **Real-time** → Socket.IO with Redis adapter for live updates
- **Rate limiting** → Express rate-limiter on all API routes
- **Security headers** → Helmet.js

[[Architecture|← Architecture]] | [[HOME|← Home]]
