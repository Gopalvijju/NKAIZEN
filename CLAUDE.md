@AGENTS.md

# Claude Integration Entry

`AGENTS.md` is auto-injected above via `@import` — governance rules, gates, and state model are already in context. This file only adds Claude-specific dispatch and project context. **Do NOT duplicate rules from AGENTS.md here.**

## Startup (every conversation)

1. Governance rules from `AGENTS.md` are loaded — follow them exactly.
2. Classify task scope from the user's message:
   - `tiny-fix` (< 3 files, no semantic change) → skip to Step 5.
   - `quick-win` (1–2 modules, clear scope) → read SSoT (Step 3), skip Step 4.
   - `feature` / `architecture-change` / `hotfix` / uncertain → continue.
3. Read `.agentcortex/context/current_state.md` (SSoT). *(Skip for tiny-fix.)*
4. Read `.agent/rules/engineering_guardrails.md`. *(Skip for tiny-fix and quick-win.)*
5. If `.agentcortex/context/work/<worklog-key>.md` exists, read to resume. *(Skip for tiny-fix.)*

## Slash Commands

`/command` dispatches via `.claude/commands/<command>.md` → canonical workflow at `.agent/workflows/<command>.md`.

## Skills

Skill metadata: `.agent/skills/*`. Full instructions: `.agents/skills/*/SKILL.md`. Activation and cache policy: `AGENTS.md §Skill Safety & Precedence` and `§Shared Phase Contracts`.

---

# NKAIZEN Project

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NKAIZEN is a unified IT + Non-IT workforce management platform for Indian staffing/facility companies. It handles CRM, HR, payroll (Indian statutory: PF/ESI/PT/TDS/LWF), compliance, fleet, assets, and employee self-service. The platform serves both IT divisions (software/ITES) and Non-IT divisions (security, facility management, transport).

- **Backend**: Node.js/Express — `main-project/backend/`
- **Frontend**: Angular 21 — `main-project/frontend/`
- **Access**: Frontend at `http://localhost:4200`, API at `http://localhost:3000/api/v1`

## Commands

### Backend

```bash
cd main-project/backend

# Development (with mock data, no real DB needed)
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js

# Or with auto-reload
npm run dev

# Tests
npm test                    # all tests, no coverage
npm run test:cover          # with coverage report
npm run test:watch          # watch mode

# Run a single test file
npx jest test/integration.hr.employee-portal.test.js
npx jest test/unit/payrollEngine.test.js

# Seed & migrate
node src/database/seedUsers.js
node src/database/migrate.js

# Load test (against staging only)
npm run load-test
```

### Frontend

```bash
cd main-project/frontend

npm start          # dev server on port 4200
npm run build      # production build
npx ng build       # verify compilation, check for errors
```

## Environment Setup

Copy `.env.example` to `.env` in the backend. Minimum required for dev:

```
NODE_ENV=development
PORT=3000
JWT_SECRET=any-local-secret
JWT_REFRESH_SECRET=any-local-refresh-secret
```

MongoDB, PostgreSQL, and Redis are **not required in development** — the mock data middleware (`src/middleware/mockData.js`) intercepts all API calls when MongoDB is disconnected.

## Architecture

### Backend Request Lifecycle

```
Request → CORS/Helmet → Rate Limiter → mockData middleware → auth middleware → Route → Controller/Service → Response
```

**Key architectural rule:** `mockData.js` is mounted at `app.use(API, ...)` **before** all real routes. It intercepts when `mongoose.connection.readyState !== 1` (MongoDB disconnected). This means in dev without a DB, all API calls are served from in-memory mock data. When adding new endpoints, always add corresponding mock data entries so they work offline.

### Dual Database Design

- **MongoDB** (`src/config/mongodb.js`): Stores operational documents — Employees, Sites, Leads, Incidents, Vehicles, Assets, Attendance
- **PostgreSQL via Supabase** (`src/config/postgres.js`): Stores transactional/financial records — PayrollRegister, Invoices, audit logs
- **Redis**: Session cache, Socket.IO scaling via `@socket.io/redis-adapter`

Models live in `src/models/` (Mongoose). PostgreSQL models are in `src/database/postgres.models.js`.

### Authentication & RBAC

`src/middleware/auth.js` handles JWT verification. In `NODE_ENV=development`, tokens starting with `mock-` bypass JWT and inject a mock user (`role: 'master'`, `orgId: 'ORG-001'`). Use `mock-token-employee-*` to get an employee-role mock user.

Roles are hierarchical (Level 0–5) defined in `src/config/roles.config.js`:
- Level 0: `master`, `super_admin` — full platform access
- Level 1: `admin`, `ceo`, `cto`, `gm`
- Level 2: `hr_mgr`, `sales_mgr`, `finance_mgr`, `ops_mgr`
- Level 3: Site supervisors
- Level 4: `employee`, `security_guard`, `driver`
- Level 5: `vendor`, `client_external`

`MODULE_PERMISSIONS` maps modules (CRM, HR, FINANCE, etc.) to allowed roles.

### Frontend Architecture

All API calls go through `core/services/api.service.ts` which reads `environment.apiUrl`. Domain services (`hr.service.ts`, `crm.service.ts`, etc.) wrap `ApiService`.

**Component style rule:** All components use **inline templates and inline styles** (no separate `.html`/`.css` files). CSS must use concrete hex values — never `var(--css-variables)` since there is no global CSS variable stylesheet. Nested SCSS (`&.active {}`) is not supported in Angular inline styles; use flat selectors (`.tab.active {}`).

**Module structure:** Each feature is a lazy-loaded module under `features/`. The `shared/` module contains reusable components: `kpi-card`, `data-table`, `pipeline`, `sidebar`, `topbar`, `chip`, `alert-banner`, `progress-bar`, `face-scan`.

**Employee self-service** (`features/me/`) is mounted at `/me` — accessible to any authenticated user regardless of role. It calls `/api/v1/me/*` endpoints.

### Payroll Engine

`src/services/payrollEngine.js` computes Indian statutory payroll. Key details:
- PF: 12% employee + 12% employer (capped at ₹15,000 wage ceiling)
- ESI: 0.75% employee + 3.25% employer (capped at ₹21,000)
- LWF: State-specific amounts and deduction months (MH, KA, TN, DL supported)
- TDS: FY2026-27 new regime slabs, ₹75k standard deduction, rebate u/s 87A, 4% cess
- PostgreSQL `PayrollRegister` table stores finalized payroll runs

### Employee Auto-Login Flow

`POST /hr/employees` auto-creates a User account:
- Login email: `empCode@orgId.nkaizen.local` (or provided email)
- Temp password: `Welcome@{last4ofPhone}`
- Returns `loginCredentials: { email, tempPassword }` in the response
- `mustChangePassword: true` flag set on the User; frontend redirects to `/change-password` on first login

### Mock Data System

`src/middleware/mockData.js` is the single source of truth for dev data. When adding a new API route:

1. Add a GET entry to the `mockData` object with the path as key
2. For POST/PUT handlers, add a `path === '/your/path'` block inside the POST/PUT section
3. Restart the backend to pick up changes (no hot reload for middleware)

Supported mock logins (POST `/auth/login`):
- `admin@nkaizen.com` → `super_admin`
- `hr_mgr@nkaizen.com` → `hr_mgr`
- `sales_mgr@nkaizen.com` → `sales_mgr`
- `employee@nkaizen.com` → `employee`
- `master_admin` / `Google123` → `master` (Core Admin)
- Any `Welcome@XXXX` password → sets `mustChangePassword: true`

### Test Structure

Tests live in `backend/test/`. All are integration-style using `supertest` against the real Express app with mocked DB calls (Jest `jest.mock()`).

The payroll router uses a factory pattern (`createRouter()`) — in tests, `NODE_ENV=test` causes `app.js` to mount a no-op middleware instead of the real payroll routes to avoid initialization side effects. Test files must create their own router instances via DI.

Coverage thresholds enforced in `jest.config.js`: 40% statements globally; `payrollEngine.js` has a stricter 50% floor.

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
