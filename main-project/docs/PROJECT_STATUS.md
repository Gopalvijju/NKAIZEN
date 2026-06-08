# NKAIZEN Platform — Project Status
**As of: 2026-05-27**
Branch: `main` | Last commit: `9bcdbb48`

---

## Quick Summary

The platform is a **fully functional, multi-tenant SaaS** workforce management system for Indian staffing and facility companies. Core business logic (HR, CRM, Payroll, Compliance, Operations) is complete. The SaaS infrastructure layer (billing, SSO, SCIM) is wired but requires credentials and cloud provisioning before it goes live. Mobile app is deferred.

---

## Module Status

### CORE INFRASTRUCTURE

| Component | Status | Notes |
|---|---|---|
| Express API skeleton | COMPLETE | 35 route groups, CORS, Helmet, rate limiting |
| MongoDB Atlas connection | COMPLETE | Cloud-connected, auto-fallback mock in dev |
| PostgreSQL / Supabase | COMPLETE | Payroll, finance, audit tables |
| Redis (session/socket) | COMPLETE | Local via docker-compose; needs cloud Redis in prod |
| JWT + RBAC (6 role levels) | COMPLETE | Roles 0–5, orgId isolation on every request |
| Mock data middleware | COMPLETE | All routes have offline mock — dev works without DB |
| Audit logging (UserAudit) | COMPLETE | Extended: IP, userAgent, severity, entity tracking |
| Error handler | COMPLETE | Centralised, sanitised (no stack traces in prod) |
| File upload (Multer) | COMPLETE | Authenticated file serving, path traversal protected |
| Socket.IO real-time | COMPLETE | Redis adapter for multi-instance |
| Secrets loader | COMPLETE | Env-var backed; Azure Key Vault uncomment path ready |
| Docker (backend) | COMPLETE | Multi-stage, non-root user, health check |
| docker-compose (local dev) | COMPLETE | Redis service for local stack |
| CI/CD — Fly.io | COMPLETE | `.github/workflows/deploy.yml` (original) |
| CI/CD — Azure | COMPLETE | `.github/workflows/deploy-azure.yml` (new) |
| Production boot guard | COMPLETE | Refuses start if JWT_SECRET weak or MOCK_DATA=true |

---

### AUTHENTICATION & ACCESS

| Component | Status | Notes |
|---|---|---|
| Email/password login | COMPLETE | bcrypt, JWT access + refresh tokens |
| Token refresh | COMPLETE | `POST /auth/refresh` |
| Password change (first login) | COMPLETE | `mustChangePassword` flag → force redirect |
| Role-based route guards | COMPLETE | Frontend AuthGuard + RoleGuard |
| Azure AD SSO (OIDC) | **WIRED — NEEDS CREDENTIALS** | Code complete; requires Azure App Registration setup (see `docs/AZURE_SSO_SETUP.md`) |
| SSO callback frontend page | COMPLETE | `/sso-complete` component stores JWT, redirects |
| SCIM 2.0 user provisioning | **WIRED — NEEDS AZURE CONFIG** | Code complete; requires SCIM config in Azure AD |

**Intervention required:** Follow `docs/AZURE_SSO_SETUP.md` to configure Azure App Registration and enable SSO per tenant.

---

### SAAS BILLING

| Component | Status | Notes |
|---|---|---|
| Organization model (plans) | COMPLETE | free / basic / premium / enterprise tiers |
| Plan enforcement middleware | COMPLETE | Rate limiting per plan; seat-limit gate on employee creation; skipped in dev unless `ENFORCE_PLANS=true` |
| Razorpay integration | **WIRED — NEEDS CREDENTIALS** | Routes complete; needs `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Razorpay webhook handler | COMPLETE | HMAC-verified; handles activate/charge/halt/cancel events |
| Plan pricing UI (frontend) | MISSING | No billing/subscription page in frontend yet |
| Subscription management admin page | MISSING | No UI for admins to see/upgrade their plan |
| Trial-to-paid conversion flow | MISSING | Backend supports it; no frontend flow |
| Invoice/receipt download | MISSING | Razorpay dashboard available; no in-app invoice view |

**Intervention required:**
1. Create Razorpay account at dashboard.razorpay.com → get test-mode API keys
2. Create subscription plans in Razorpay dashboard → paste plan IDs as `RAZORPAY_PLAN_BASIC`, `RAZORPAY_PLAN_PREMIUM` in `.env`
3. Set webhook URL in Razorpay dashboard: `https://api.yourdomain.com/api/v1/billing/webhook`
4. Build billing frontend pages (described in MISSING items above)

---

### CRM MODULE

| Component | Status | Notes |
|---|---|---|
| Lead management | COMPLETE | Pipeline stages, status, estimated value |
| Client accounts | COMPLETE | Account list, status tracking |
| Contracts | COMPLETE | Active/expired, contract value |
| Sales pipeline (Kanban) | COMPLETE | Stage-based drag view |
| Site surveys | COMPLETE | Survey creation with GPS/checklist |
| CRM dashboard | COMPLETE | KPIs, lead stats |
| Email notifications on lead change | MISSING | No SMTP trigger on lead stage change |
| Contract expiry alerts | MISSING | No automated reminders |
| PDF contract generation | MISSING | PDFKit installed but no contract PDF endpoint |

---

### HR MODULE

| Component | Status | Notes |
|---|---|---|
| Employee CRUD | COMPLETE | Full profile, transfer, exit flows |
| Employee auto-login creation | COMPLETE | `empCode@orgId.nkaizen.local` + temp password |
| Attendance tracking | COMPLETE | Check-in/out, face-scan integration |
| Leave management | COMPLETE | Balance, apply, approve/reject |
| Hiring / requisitions | COMPLETE | Internal requisition flow |
| Helpline | COMPLETE | HR helpline ticket submission |
| Face recognition enrollment | COMPLETE | Multi-descriptor, quality scoring, auto-threshold |
| Face recognition attendance | COMPLETE | Dual-metric matching (Euclidean + Cosine) |
| Project history tracking | COMPLETE | Employee project assignment history |
| Loans (HR side) | COMPLETE | Loan applications tracked |
| Bulk employee CSV import | MISSING | No bulk upload endpoint or UI |
| Employee document upload | MISSING | Upload endpoint exists but no UI to attach docs to employees |
| Org chart / hierarchy view | MISSING | No visual org chart |
| Performance reviews | MISSING | No appraisal or review module |

---

### PAYROLL MODULE

| Component | Status | Notes |
|---|---|---|
| Payroll engine (Indian statutory) | COMPLETE | PF 12%, ESI 0.75%, PT (4 states), TDS FY26-27 new regime, LWF |
| Payslip generation | COMPLETE | PDF-ready calculations per employee |
| Payroll run | COMPLETE | Batch processing with PostgreSQL register |
| Loan deductions | COMPLETE | Tracked and deducted from salary |
| Payroll anomaly detection | COMPLETE | Flags unusual salary changes |
| Bonus / arrears processing | MISSING | No ad-hoc bonus or arrear calculation |
| Form 16 / TDS certificate generation | MISSING | No PDF generation for Form 16 |
| PF ECR file generation | MISSING | No EPFO ECR text file export |
| ESI monthly return file | MISSING | No ESIC text file export |
| Salary bank disbursement file | MISSING | No bank transfer file (NEFT/RTGS format) |

**Intervention required:** Statutory filing exports (PF ECR, ESI, Form 16) are legally required for compliance but not yet built. These need dedicated development sprints.

---

### COMPLIANCE MODULE

| Component | Status | Notes |
|---|---|---|
| Compliance dashboard | COMPLETE | Alerts, status tracking |
| Client portal (external) | COMPLETE | Read-only client view of compliance status |
| SSLG Hub | COMPLETE | Security, Safety, Legal, Governance tracking |
| License tracking | COMPLETE | License model exists, license routes present |
| Document expiry alerts | MISSING | No automated alerts when licenses expire |
| Regulatory filing tracker | MISSING | No calendar/tracker for PF/ESI/PT due dates |

---

### OPERATIONS MODULE

| Component | Status | Notes |
|---|---|---|
| Site management | COMPLETE | Sites list, details, assignment |
| Roster management | COMPLETE | Shift planning, roster view |
| War room (incident command) | COMPLETE | Real-time incident coordination |
| Incident tracking | COMPLETE | Incident log, severity, resolution |
| Fleet management | COMPLETE | Vehicle list, trip log, fuel log |
| Asset management | COMPLETE | Asset list, inventory tracking |
| SSLG operations | COMPLETE | Safety/Security/Legal/Governance |
| Non-IT operations dashboard | COMPLETE | Overview of all non-IT operations |
| Geofence check-in | COMPLETE | GPS-based attendance validation |
| Fleet maintenance scheduling | MISSING | No preventive maintenance calendar |
| Asset depreciation tracking | MISSING | No depreciation schedule calculation |
| Bulk asset CSV import | MISSING | No batch import for assets |
| Site survey analytics | MISSING | No trend/history view for site survey scores |

---

### IT OPERATIONS MODULE

| Component | Status | Notes |
|---|---|---|
| IT inventory | COMPLETE | Hardware/software asset tracking |
| Sprint planning | COMPLETE | Agile sprint board |
| Bug tracking | COMPLETE | Issue/bug log with status |
| IT project list | COMPLETE | IT project tracking |
| IT helpdesk | COMPLETE | Ticket system |
| Analytics dashboard | COMPLETE | Platform usage analytics |
| SLA monitoring | MISSING | No SLA breach alerts for helpdesk tickets |
| Integration with external Jira/GitHub | MISSING | No two-way sync |

---

### FINANCE MODULE

| Component | Status | Notes |
|---|---|---|
| Finance reports | COMPLETE | Revenue, expense, P&L views |
| Invoice generation | COMPLETE | PostgreSQL-backed invoice records |
| Reimbursement claims (ESS) | COMPLETE | Submit, approve, pay workflow |
| Budget tracking | MISSING | No budget vs. actual module |
| GST filing data | MISSING | No GSTR-1/3B data export |
| TDS filing data | MISSING | No 26Q/24Q quarterly return export |
| Bank reconciliation | MISSING | No bank statement import/match |

---

### EMPLOYEE SELF-SERVICE (ESS — /me portal)

| Component | Status | Notes |
|---|---|---|
| My dashboard | COMPLETE | Profile summary, quick links |
| My payslips | COMPLETE | Payslip history with ₹ formatting |
| My leave | COMPLETE | Balance cards, apply leave, request history |
| My attendance | COMPLETE | Last 30 days records |
| My documents | COMPLETE | Document list (upload needs HR side) |
| Change password | COMPLETE | Current + new + confirm with mismatch check |
| Download payslip as PDF | MISSING | No PDF download button on payslip list |
| Leave approval notifications | MISSING | No email/push when leave is approved/rejected |
| Profile self-edit | MISSING | Employee cannot update their own contact/bank details |

---

### RECRUITMENT MODULE

| Component | Status | Notes |
|---|---|---|
| Job postings | COMPLETE | Create, list, manage openings |
| Candidate pipeline | COMPLETE | applied → screening → interview → offered → joined |
| Candidate stage advance | COMPLETE | One-click stage progression with reject |
| HR requisitions | COMPLETE | Internal headcount request workflow |
| External job portal / careers page | MISSING | No public-facing job listing page |
| Resume upload / parsing | MISSING | No CV upload or parsing |
| Interview scheduling | MISSING | No calendar integration for interviews |
| Offer letter generation | MISSING | No PDF offer letter template |

---

### AI ASSISTANT

| Component | Status | Notes |
|---|---|---|
| Claude API integration | COMPLETE | Conversation history, compact context injection |
| Local intelligence fallback | COMPLETE | Works offline when Anthropic API is unavailable |
| Platform-aware context | COMPLETE | AI reads real platform data (invoices, employees) |
| AI status endpoint | COMPLETE | `GET /ai/status` shows active mode |
| AI-driven anomaly suggestions | MISSING | No proactive AI-triggered alerts |
| Document summarisation | MISSING | No PDF/file upload for AI analysis |

---

### REPORTS MODULE

| Component | Status | Notes |
|---|---|---|
| Reports dashboard | COMPLETE | Unified report view |
| Analytics service | COMPLETE | Platform usage analytics |
| Load testing | COMPLETE | `npm run load-test` covers all 10 modules |
| Custom report builder | MISSING | No drag-and-drop custom report |
| Scheduled report emails | MISSING | No cron-triggered email reports |
| Export to Excel | MISSING | ExcelJS installed but no export endpoints on reports |

---

## Test Coverage

| Area | Status | Files |
|---|---|---|
| Payroll engine (unit) | COMPLETE | `payrollEngine.test.js`, `payrollEngine.expanded.test.js`, `payroll_anomalies.test.js` |
| Auth (unit) | COMPLETE | `auth.test.js` |
| AI service (unit) | COMPLETE | `aiService.test.js`, `aiRoutes.test.js` |
| Analytics (unit) | COMPLETE | `analytics.test.js`, `analytics_full.test.js` |
| Compliance service (unit) | COMPLETE | `complianceService.test.js` |
| SSLG service (unit) | COMPLETE | `sslgService.test.js` |
| Face recognition (unit) | COMPLETE | `faceSignatureService.test.js` |
| Socket service (unit) | COMPLETE | `socketService.test.js` |
| Storage service (unit) | COMPLETE | `storageService.test.js` |
| Audit service (unit) | COMPLETE | `auditService.test.js` |
| Billing service (unit) | COMPLETE | `billingService.test.js` |
| Integration — auth+payroll | COMPLETE | `integration.auth.payroll.test.js` |
| Integration — endpoints | COMPLETE | `integration.endpoints.test.js` |
| Integration — face recognition | COMPLETE | `integration.face.recognition.test.js` |
| **SSO routes** | MISSING | No tests for `sso.routes.js` |
| **SCIM routes** | MISSING | No tests for `scim.routes.js` |
| **Billing routes** | MISSING | No tests for `billing.routes.js` (Razorpay) |
| **ESS routes** | MISSING | No tests for `me.routes.js` |
| **Recruitment routes** | MISSING | No tests for `recruitment.routes.js` |
| **Reimbursement routes** | MISSING | No tests for `reimbursement.routes.js` |
| E2E (Playwright) | PARTIAL | Infrastructure set up; HR north-star flow only |

---

## Things That Need Your Intervention (Prioritised)

### Must Do Before Going Live

| # | Action | Where | Effort |
|---|---|---|---|
| 1 | Set production secrets (JWT, MONGO_URI, Razorpay, OIDC, SCIM key) | `.env` / Azure Key Vault | 30 min |
| 2 | Create Razorpay account + plans + webhook URL | dashboard.razorpay.com | 1 hour |
| 3 | Create Azure App Registration for SSO | portal.azure.com | 1 hour |
| 4 | Configure SSO per tenant via `PUT /api/v1/sso/config` | API call | 15 min |
| 5 | Provision Azure Container Apps environment + ACR | Azure CLI (commands in `docs/AZURE_SSO_SETUP.md §6`) | 2 hours |
| 6 | Set GitHub Secrets (`AZURE_CREDENTIALS`, `AZURE_STATIC_WEB_APPS_API_TOKEN`) | GitHub → Settings → Secrets | 30 min |
| 7 | Fix npm cache permission: `sudo chown -R $(whoami) ~/.npm` | Terminal | 1 min |
| 8 | Widen `engines.node` in `package.json` to include Node 24 (current runtime is v24.14.1 but package.json says `<23`) | `package.json` | 5 min |

### Should Do Soon (Development)

| # | Feature | Estimated Effort |
|---|---|---|
| 9 | Billing frontend: plan selector, subscription status page, upgrade/cancel UI | 2–3 days |
| 10 | Write tests for SSO, SCIM, billing, ESS, recruitment, reimbursement routes | 2 days |
| 11 | Statutory export files: PF ECR, ESI monthly return, Form 16 PDF, 26Q TDS | 3–4 days each |
| 12 | Employee bulk CSV import (HR module) | 1–2 days |
| 13 | Payslip PDF download in ESS portal | 1 day |
| 14 | Contract expiry + document expiry email alerts | 1 day |
| 15 | Employee self-edit profile (contact, bank details — with approval workflow) | 2 days |

### Nice to Have (Future Sprints)

| Feature | Notes |
|---|---|
| Mobile app (Phase 4) | Explicitly deferred by user; React Native recommended |
| External careers page | Public job listing at careers.yourdomain.com |
| Resume parsing | Upload CV → auto-fill candidate fields |
| Custom report builder | Drag-and-drop report designer |
| GST filing data export | GSTR-1 / 3B formatted CSV/JSON |
| Performance reviews | Appraisal cycles, 360° feedback |
| Org chart | Visual employee hierarchy |
| Budget vs. actual module | Finance planning |
| Azure Key Vault secrets | Uncomment 3 lines in `secrets.js` + `npm install @azure/keyvault-secrets @azure/identity` |
| Jira/GitHub two-way sync | IT operations integration |
| Scheduled email reports | `node-cron` is already installed |

---

## How to Resume Development

### Start backend in dev mode (no DB required):
```bash
cd main-project/backend
MOCK_DATA=true NODE_ENV=development node src/app.js
# or:
npm run dev
```

### Start frontend:
```bash
cd main-project/frontend
npm start
# Opens at http://localhost:4200
```

### Mock logins (no real credentials needed in dev):
| Email | Password | Role |
|---|---|---|
| `admin@nkaizen.com` | `any` | super_admin |
| `hr_mgr@nkaizen.com` | `any` | hr_mgr |
| `sales_mgr@nkaizen.com` | `any` | sales_mgr |
| `employee@nkaizen.com` | `any` | employee |
| `master_admin` | `Google123` | master (Core Admin) |

### TypeScript check (before committing frontend changes):
```bash
cd main-project/frontend
npx tsc --project tsconfig.app.json --noEmit
```

### Run tests:
```bash
cd main-project/backend
npm test
```

---

## Architecture Quick Reference

```
Request
  → CORS / Helmet / Rate Limiter
  → mockData middleware (intercepts in dev when MongoDB is off)
  → SSO / SCIM / Billing routes (own auth, no JWT needed)
  → soft-authenticate (sets req.user if JWT present)
  → enforcePlan (checks subscription status + rate limits)
  → individual routes (each applies authenticate + authorize)
  → Controller / Service
  → Response
```

**Key files:**
- `backend/src/app.js` — main entry, all middleware and route mounts
- `backend/src/middleware/auth.js` — JWT auth + RBAC
- `backend/src/middleware/planEnforcement.js` — SaaS plan gates
- `backend/src/middleware/mockData.js` — add new mock routes here
- `backend/src/config/roles.config.js` — role hierarchy and module permissions
- `backend/src/services/payrollEngine.js` — Indian statutory payroll engine
- `frontend/src/app/core/services/api.service.ts` — all HTTP calls go through this
- `frontend/src/app/shared/components/sidebar/sidebar.component.ts` — nav menu

---

## Commit History (last 8)

```
9bcdbb48  chore(deps): install razorpay + openid-client
e0dc015c  feat(saas): Phase 1-3+5 — Azure infra, billing, SSO/SCIM, security
b359ccc9  fix(frontend): resolve ESLint/TS errors across all feature modules
7b66b5e6  feat: add ESS, Recruitment, and Reimbursements modules
64f3cb39  chore: consolidate root docs/scripts/testing into main-project
28f36c7f  feat(deploy): complete production deployment stack
d088e0b5  ci+test: expand CI/CD pipelines and add 25 new tests
f474a973  fix(frontend): resolve 2 remaining build errors blocking ng build
```
