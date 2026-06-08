# NKAIZEN SaaS — Company Registration & Instant Salary Disbursement

**Date:** 2026-05-27  
**Status:** Approved for implementation  
**Approach:** Option B — Progressive server-side creation (each wizard step saves immediately)

---

## 1. Scope

Two connected features built as one end-to-end flow:

1. **Company Registration** — 5-step wizard for self-serve SaaS onboarding. Hybrid model: public self-serve signup + NKAIZEN team manual creation via admin panel.
2. **Instant Salary Disbursement** — Replace NEFT batch file with live IMPS payouts via RazorpayX API. Supports two modes: company uses their own RazorpayX account, or NKAIZEN manages disbursement on their behalf.

---

## 2. Data Model Changes

### `Organization` model — new fields

```js
// Top-level additions
gstNumber:   { type: String, trim: true },
cin:         { type: String, trim: true },   // Company Identification Number
pan:         { type: String, trim: true },
companyType: { type: String, enum: ['pvt_ltd','llp','proprietorship','partnership','public_ltd','other'] },

// Onboarding progress
onboarding: {
  currentStep:    { type: Number, default: 1 },       // 1–5
  completedSteps: [Number],                            // e.g. [1,2,3]
  status:         { type: String, enum: ['setup','active'], default: 'setup' }
},

// Payout configuration
payoutConfig: {
  mode:              { type: String, enum: ['own_razorpayx','nkaizen_managed'], default: 'nkaizen_managed' },
  razorpayxKeyId:    String,   // AES-256-GCM encrypted (same pattern as oidc.clientSecretEnc)
  razorpayxKeySecret:String,   // AES-256-GCM encrypted — NEVER returned in API responses
  bankAccount: {
    accountHolderName: String,
    accountNumber:     String,
    ifscCode:          String,
    bankName:          String
  }
}
```

### `Employee` model — new field

```js
razorpayFundAccountId: String  // Stored after first RazorpayX fund account creation — reused on subsequent payouts
```

---

## 3. API Endpoints

All under `/api/v1`. New routes marked ✨.

### Onboarding (public + setup-user)

| Method | Path | Auth | Action |
|--------|------|------|--------|
| ✨ `POST` | `/public/register` | None | Create User + Org stub (step 1). Sends 6-digit OTP to email. |
| ✨ `POST` | `/public/verify-email` | None | Verify OTP. Returns JWT with role `super_admin`, org status `setup`. |
| ✨ `GET` | `/onboarding/state` | JWT (setup) | Returns `{ currentStep, completedSteps, org }` — for wizard resume. |
| ✨ `PATCH` | `/onboarding/step/2` | JWT (setup) | Save company details (name, GST, CIN, PAN, address, logo, companyType). |
| ✨ `PATCH` | `/onboarding/step/3` | JWT (setup) | Upsert sites. Body: `{ sites: [...] }`. Creates new sites and updates existing by `siteCode`. Does not delete — removal handled separately post-setup. |
| ✨ `PATCH` | `/onboarding/step/4` | JWT (setup) | Save bank account + payout mode. Encrypts RazorpayX keys if mode = own_razorpayx. |
| ✨ `PATCH` | `/onboarding/step/5` | JWT (setup) | Create Razorpay subscription. Sets `org.onboarding.status = 'active'`. Returns full JWT. |

### Payroll — disbursement

| Method | Path | Auth | Action |
|--------|------|------|--------|
| ✨ `POST` | `/payroll/disburse` | JWT (finance_mgr, super_admin) | Trigger RazorpayX IMPS payouts for an approved payroll run. |
| ✨ `POST` | `/payroll/disburse/webhook` | RazorpayX signature | Update payout status (paid / failed) per employee. |

### Admin — company management (NKAIZEN team only)

| Method | Path | Auth | Action |
|--------|------|------|--------|
| ✨ `GET` | `/admin/companies` | JWT (master, super_admin) | Paginated list with stats (sites count, employee count, plan, payout status, onboarding step). |
| ✨ `POST` | `/admin/companies` | JWT (master, super_admin) | Manually create a tenant (skips wizard, sets all steps complete). |
| ✨ `GET` | `/admin/companies/:orgId` | JWT (master, super_admin) | Full company profile (org details, sites, subscription, payout config — keys redacted). |
| ✨ `PATCH` | `/admin/companies/:orgId` | JWT (master, super_admin) | Edit any org field. |
| ✨ `POST` | `/admin/companies/:orgId/resume-link` | JWT (master, super_admin) | Generate + email a magic resume link to the company admin. |

---

## 4. Backend Services

### `onboardingService.js`

- `createTenant(name, email, password, mobile)` — Step 1. Generates `orgId` (slug + random suffix). Creates `User` (role: `super_admin`, `mustChangePassword: false`) and `Organization` (status: `setup`, step: 1). Sends OTP via nodemailer.
- `verifyEmail(email, otp)` — Checks bcrypt OTP hash, marks email verified, returns JWT.
- `saveStep(orgId, step, data)` — Validates and persists each step. Updates `onboarding.completedSteps` and `onboarding.currentStep`.
- `generateResumeLink(orgId)` — Creates a signed JWT (24h TTL) encoding `orgId` + `currentStep`. Emails it.

### `razorpayxService.js`

- `getClient(org)` — Returns a `Razorpay` instance. If `org.payoutConfig.mode === 'own_razorpayx'`, decrypts stored keys. Otherwise uses `process.env.RAZORPAYX_KEY_ID / SECRET`.
- `ensureFundAccount(razorpayClient, employee)` — Creates RazorpayX Contact + Fund Account for employee bank details. Stores `razorpayFundAccountId` on Employee model. Idempotent — skips if already exists.
- `createPayout(razorpayClient, fundAccountId, amountPaise, narration)` — Calls RazorpayX `POST /payouts`. Returns `{ payoutId, status }`.
- `verifyWebhookSignature(rawBody, signature)` — Validates `X-Razorpay-Signature` using `RAZORPAYX_WEBHOOK_SECRET`.

### Disbursement flow (`POST /payroll/disburse`)

```
1. Load PayrollRegister records where { payrollRunId, status: 'approved' }
2. Load org.payoutConfig
3. getClient(org)
4. For each record (in parallel, max 5 concurrent):
   a. Load employee bank details
   b. ensureFundAccount(client, employee)
   c. createPayout(client, fundAccountId, netPay * 100, `${empCode} ${payrollMonth}`)
   d. Update PayrollRegister: { disbursementStatus: 'processing', razorpayPayoutId }
5. Return { total, processing: N, failed: [] }
```

Webhook handler updates each `PayrollRegister.disbursementStatus` to `'paid'` or `'failed'` when RazorpayX fires.

---

## 5. Frontend (Angular 17)

### New modules

```
features/onboarding/                    — lazy-loaded, no auth guard, public route /register
  onboarding.module.ts
  onboarding-routing.module.ts          — child routes: account, company, sites, bank, plan
  onboarding-wizard.component.ts        — step bar, progress, shared layout (inline template)
  steps/
    step1-account.component.ts
    step2-company.component.ts
    step3-sites.component.ts            — slide-over panel for add/edit site
    step4-bank.component.ts             — payout mode cards + bank form
    step5-plan.component.ts             — Razorpay checkout integration

features/admin/companies/               — master/super_admin only
  companies.module.ts
  companies-list.component.ts           — searchable table, filter by status/plan
  company-profile.component.ts          — tabbed: Overview, Sites, Employees, Billing, Payout, Audit
```

### Routing

```
/register            → redirects to /register/account
/register/account    → Step1AccountComponent   (no auth guard)
/register/company    → Step2CompanyComponent   (setup-user guard: JWT + status=setup)
/register/sites      → Step3SitesComponent
/register/bank       → Step4BankComponent
/register/plan       → Step5PlanComponent
/admin/companies     → CompaniesListComponent  (role guard: master, super_admin)
/admin/companies/:id → CompanyProfileComponent
```

**Setup guard:** If user has JWT with `org.onboarding.status === 'setup'`, redirect to `/register/<currentStep>` on any protected route until onboarding complete. Steps must be completed in order — attempting to navigate to step N+2 while on step N redirects back to step N+1.

### Key UX rules (inline styles + hex colours, no CSS variables)

- Step bar: completed steps show `#059669` (green check), current step `#1e5fa8` (blue), upcoming `#e5e7eb` (grey)
- Slide-over for Add Site: required fields = name, type, city, state. All other fields show as collapsible "Advanced details" section
- Payout mode: "Own RazorpayX" card has `border: 2px solid #1e5fa8` + "RECOMMENDED" badge. NKAIZEN Managed has `border: 1px solid #e5e7eb`
- Admin profile: yellow progress bar (`background: #f59e0b`) for `status === 'setup'` orgs, "Send Resume Link" button calls `POST /admin/companies/:orgId/resume-link`
- All components: inline templates, inline styles, flat CSS selectors (no nested `&.active {}`)

---

## 6. Security

- RazorpayX `keySecret` encrypted with AES-256-GCM (same `encryptSecret` / `decryptSecret` helpers in `src/config/secrets.js`). Never returned in any GET response — use `.select('-payoutConfig.razorpayxKeySecret')`.
- OTP stored as `bcrypt` hash on User, expires 15 min. Cleared after verification.
- Webhook endpoint validates `X-Razorpay-Signature` before any DB write. Returns `400` on invalid signature.
- Resume link is a signed JWT (24h TTL) — not a plain orgId in the URL.
- `planEnforcement` middleware already blocks all non-onboarding routes while `org.onboarding.status === 'setup'`.

---

## 7. Mock Data

Add to `mockData.js` for all new routes so they work in dev without a DB:

- `GET /onboarding/state` → mock org at step 3
- `PATCH /onboarding/step/*` → echo success
- `GET /admin/companies` → array of 3 mock orgs (one active, one trial, one stuck at step 3)
- `GET /admin/companies/:orgId` → full mock profile
- `POST /payroll/disburse` → mock `{ total: 5, processing: 5, failed: [] }`

---

## 8. Testing

- Unit tests: `razorpayxService` (mock Razorpay SDK), `onboardingService` (mock mongoose)
- Integration tests: wizard step endpoints (step 1→5 happy path, OTP expiry, duplicate email)
- Integration tests: `/payroll/disburse` (approved run → processing), webhook handler (paid/failed)
- Admin routes: list pagination, profile fetch, resume-link generation

---

## 9. Out of Scope

- Razorpay subscription plan UI beyond checkout embed (pricing page is a separate feature)
- SCIM/SSO during onboarding (added post-onboarding in Settings)
- Multi-admin invite during wizard (Step 5 can include "Invite team" as optional — full team management is post-setup)
- RazorpayX Route / PA license setup (NKAIZEN managed mode uses existing account — legal/compliance work is separate)
