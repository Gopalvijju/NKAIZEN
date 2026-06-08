---
tags: [moc, architecture]
aliases: [Architecture Index]
---

# 📐 Architecture

> NKAIZEN is a multi-tenant, dual-database SaaS platform with a mock-data-first development model.

## Pages in this Section

- [[System Overview]] — high-level component diagram and tech stack
- [[Request Lifecycle]] — CORS → Rate Limiter → Mock Data → Auth → Route → Controller
- [[Dual Database Design]] — MongoDB vs PostgreSQL decision boundary
- [[Mock Data System]] — how dev-without-DB works
- [[Multi-Tenancy]] — orgId isolation, branch structures

## Key Principles

| Principle | Detail |
|-----------|--------|
| **Mock-first dev** | All endpoints work offline via `src/middleware/mockData.js` |
| **Dual DB** | MongoDB for documents, PostgreSQL for financial/audit records |
| **Role hierarchy** | 6 levels (L0–L5), enforced at middleware layer |
| **Inline components** | Angular: inline templates, inline styles, hex colors only |
| **Factory pattern** | Payroll router uses `createRouter()` for testability |

## Tech Stack

```
Frontend:    Angular 17 + TypeScript
Backend:     Node.js 20 + Express
Primary DB:  MongoDB (Mongoose)
Finance DB:  PostgreSQL via Supabase
Cache:       Redis + Socket.IO Redis Adapter
Auth:        JWT (access + refresh tokens)
```

[[HOME|← Home]]
