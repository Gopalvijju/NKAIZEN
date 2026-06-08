---
tags: [adr, architecture, development]
status: accepted
---

# ADR-002: Mock-Data-First Development

**Status**: Accepted  
**Relates to**: [[../01-Architecture/Mock Data System]]

## Context

The NKAIZEN team needed to develop and demo the frontend and API without requiring a running database. Database setup adds friction for new developers and makes CI/CD more complex.

## Decision

Implement `src/middleware/mockData.js` — mounted **before** all real routes — that intercepts ALL API requests when MongoDB is disconnected, returning in-memory data.

Trigger condition: `mongoose.connection.readyState !== 1`

## Rationale

| Alternative | Problem |
|-------------|---------|
| Always require DB | Blocks new devs; breaks CI without a DB service |
| Test fixtures only | Only useful in tests, not during browser dev |
| Docker Compose DB | Adds dependency, doesn't solve offline dev |
| **Mock middleware** | Zero-dependency offline dev; same API contract ✅ |

## Consequences

**Easier:**
- New developers are productive immediately
- Frontend can be built and tested without a real backend
- Demos work anywhere, no DB required

**Harder:**
- Every new endpoint must also have a mock data entry
- Developers must restart the backend after adding mock data (no hot reload for middleware)
- Risk of mock data drifting from real data shape

**Rule:** When adding a new API endpoint, always add a corresponding mock entry in `mockData.js`.

[[Decisions|← Decisions]]
