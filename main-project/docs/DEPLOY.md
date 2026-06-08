# NKAIZEN — Production Deployment Runbook

> Region: Mumbai (`bom`) | Backend: `nkaizen-api.fly.dev` | Frontend: `nkaizen-web.fly.dev`

---

## Prerequisites (one-time setup)

```bash
# 1. Install Fly CLI
brew install flyctl

# 2. Log in
fly auth login

# 3. Confirm account
fly auth whoami
```

---

## Step 1 — MongoDB Atlas

1. Go to https://cloud.mongodb.com → **Create Project** → name it `nkaizen-prod`
2. Create a **Shared M10** cluster → region **Mumbai (ap-south-1)**
3. **Database Access** → Add user `nkaizen_app` → Autogenerate strong password → save it
4. **Network Access** → Add IP `0.0.0.0/0` (Fly.io uses dynamic IPs)
5. **Connect** → **Drivers** → copy the connection string:
   ```
   mongodb+srv://nkaizen_app:<PASSWORD>@cluster0.xxxxx.mongodb.net/nkaizen?retryWrites=true&w=majority
   ```
6. Replace `<PASSWORD>` with the password from step 3.

---

## Step 2 — Supabase (PostgreSQL + Storage)

1. Go to https://supabase.com → **New Project** → name `nkaizen-prod`, region **South Asia (Mumbai)**
2. Wait for provisioning (~2 min)
3. **Settings → API** → copy:
   - `URL` → `SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_KEY` (keep secret — bypasses RLS)
4. **Storage** → Create bucket `nkaizen-files` → **public: false**
5. Run migrations (from your machine with the DB URL):
   ```bash
   cd main-project/backend
   POSTGRES_URL="<supabase-connection-string>" node src/database/migrate.js
   ```

---

## Step 3 — Redis (Upstash)

1. Go to https://upstash.com → **Create Database** → region **ap-south-1**
2. Copy the `REDIS_URL` (starts with `rediss://`)

---

## Step 4 — Fly.io: Backend

```bash
cd main-project/backend

# First-time: create the app (skip if already exists)
fly launch --copy-config --no-deploy --name nkaizen-api

# Set all secrets (never put these in fly.toml or git)
fly secrets set \
  JWT_SECRET="$(openssl rand -hex 32)" \
  JWT_REFRESH_SECRET="$(openssl rand -hex 32)" \
  MONGO_URI="mongodb+srv://nkaizen_app:PASSWORD@cluster0.xxxxx.mongodb.net/nkaizen" \
  SUPABASE_URL="https://xxxxx.supabase.co" \
  SUPABASE_SERVICE_KEY="eyJhbGci..." \
  REDIS_URL="rediss://default:xxx@xxx.upstash.io:6379" \
  ANTHROPIC_API_KEY="sk-ant-..." \
  --app nkaizen-api

# Optional: NVIDIA NIM (if using dual-provider AI)
fly secrets set NVIDIA_API_KEY="nvapi-..." --app nkaizen-api

# Deploy
fly deploy --app nkaizen-api

# Verify health
curl https://nkaizen-api.fly.dev/health
# Expected: {"status":"ok","timestamp":"..."}

# Seed initial users
fly ssh console --app nkaizen-api -C "node src/database/seedUsers.js"
```

---

## Step 5 — Fly.io: Frontend

```bash
cd main-project/frontend

# First-time: create the app
fly launch --copy-config --no-deploy --name nkaizen-web

# Set the backend API URL (so Angular's environment knows where to call)
# Update src/environments/environment.prod.ts first (see note below)

# Deploy
fly deploy --app nkaizen-web

# Verify
curl -I https://nkaizen-web.fly.dev/
# Expected: HTTP/2 200
```

> **Note:** Before deploying frontend, update `src/environments/environment.prod.ts`:
> ```typescript
> export const environment = {
>   production: true,
>   apiUrl: 'https://nkaizen-api.fly.dev/api/v1'
> };
> ```

---

## Step 6 — GitHub Actions secrets (for auto-deploy)

In your GitHub repo → **Settings → Secrets and variables → Actions**:

| Secret name | Value |
|---|---|
| `FLY_API_TOKEN` | Run `fly tokens create deploy -x 999999h` and paste the output |

That's it — every push to `main` will now auto-deploy via `.github/workflows/deploy.yml`.

---

## Step 7 — Smoke Test Checklist

After deploy, verify these manually:

```bash
BASE=https://nkaizen-api.fly.dev/api/v1

# Auth
curl -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nkaizen.com","password":"Admin@123"}'
# → {"token":"...", "user":{...}}

# Capture token
TOKEN=$(curl -s -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nkaizen.com","password":"Admin@123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# HR employees list
curl -H "Authorization: Bearer $TOKEN" $BASE/hr/employees
# → {"employees":[...]}

# Payroll engine
curl -H "Authorization: Bearer $TOKEN" $BASE/payroll/run \
  -H "Content-Type: application/json" \
  -d '{"month":"2026-04-01","orgId":"ORG-001"}'

# AI status
curl -H "Authorization: Bearer $TOKEN" $BASE/ai/status
# → {"ok":true,"mode":"live",...}
```

---

## Rollback

```bash
# List recent releases
fly releases --app nkaizen-api

# Roll back to previous
fly deploy --image registry.fly.io/nkaizen-api:<previous-version> --app nkaizen-api
```

---

## Environment Variable Reference

| Variable | Required | Description |
|---|---|---|
| `JWT_SECRET` | ✅ | 32-byte hex, signs access tokens |
| `JWT_REFRESH_SECRET` | ✅ | 32-byte hex, signs refresh tokens |
| `MONGO_URI` | ✅ | MongoDB Atlas connection string |
| `SUPABASE_URL` | ✅ | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | ✅ | Supabase service role key |
| `REDIS_URL` | Optional | Enables Socket.io Redis adapter for scaling |
| `ANTHROPIC_API_KEY` | Optional | Claude AI integration |
| `NVIDIA_API_KEY` | Optional | NVIDIA NIM (nvapi- prefix) — takes priority over Anthropic |
| `MOCK_DATA` | — | Set to `"false"` in production (handled by fly.toml) |
