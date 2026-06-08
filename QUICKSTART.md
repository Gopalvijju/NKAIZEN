# NKAIZEN — Quick Start (Client Testing)

Run the full platform locally in **mock mode** — no database required. Two terminals, ~5 minutes.

## Prerequisites
- **Node.js 20 LTS** and **npm 10+** (`node -v` → should be v20.x)
- That's it. No MongoDB / PostgreSQL / Redis needed for mock-mode testing.

## 1. Get the code
```bash
git clone https://github.com/whiskyCavalier/NKAIZEN.git
cd NKAIZEN
```

## 2. Start the backend (Terminal 1)
```bash
cd main-project/backend
npm install
LITE_MODE=true MOCK_DATA=true NODE_ENV=development PORT=3000 \
  JWT_SECRET=local-dev-secret JWT_REFRESH_SECRET=local-dev-refresh \
  node src/app.js
```
Wait for: `NKAIZEN API running on port 3000 [development] (LITE MODE READY)`.
API base: `http://localhost:3000/api/v1` · health check: `http://localhost:3000/api/v1/health`

## 3. Start the frontend (Terminal 2)
```bash
cd main-project/frontend
npm install
npm start
```
Open **http://localhost:4200**

## 4. Log in
| Field | Value |
|-------|-------|
| Email | `admin@nkaizen.com` |
| Password | `Admin@123` |

(Full-access admin. Other roles: `hr_mgr@nkaizen.com`, `sales_mgr@nkaizen.com`, `employee@nkaizen.com` — any password works in mock mode.)

## 5. What to test
Every module is reachable from the sidebar and loads with sample data:
Dashboard · CRM · HR · Payroll · Operations · Finance · Reports · Compliance ·
AI Assistant · Recruitment · Reimbursements · Analytics (BI) · Fleet · Assets ·
Employee Self-Service (`/me`) · Admin → Companies.

**Company onboarding wizard:** open **http://localhost:4200/register** — a 5-step
self-signup flow (account → OTP → company → sites → bank/payout → plan). In mock
mode, **any 6-digit code** works at the OTP step.

## Notes
- **Mock mode** serves realistic in-memory data — ideal for evaluating the UI and
  flows. Nothing is persisted; restarting the backend resets everything.
- **Real-data / live mode** (actual persistence, OTP emails, RazorpayX payouts)
  needs a `.env` with: `MONGO_URI`, `JWT_SECRET`, `ENCRYPTION_KEY` (64 hex chars),
  `RAZORPAYX_KEY_ID` / `RAZORPAYX_KEY_SECRET` / `RAZORPAYX_WEBHOOK_SECRET`,
  `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`. See `main-project/backend/.env.example`.
- Full reference: [`README.md`](README.md).
