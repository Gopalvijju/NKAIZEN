# Fly.io Deployment Runbook — NKAIZEN Platform

## Pre-requisites

```bash
# Install Fly CLI (one-time)
curl -L https://fly.io/install.sh | sh
export PATH="$HOME/.fly/bin:$PATH"
fly auth login
```

## First-Time Backend Deploy

```bash
cd main-project/backend

# 1. Create the app (do NOT deploy yet)
fly launch --copy-config --no-deploy --name nkaizen-api --region bom

# 2. Set all secrets (rotate from the values below after first login)
fly secrets set --app nkaizen-api \
  JWT_SECRET=$(openssl rand -hex 32) \
  JWT_REFRESH_SECRET=$(openssl rand -hex 32) \
  MONGO_URI="mongodb+srv://Nkaizen_DB:<ATLAS_PASSWORD>@cluster0.zffebeb.mongodb.net/nkaizen_crm?retryWrites=true&w=majority" \
  SUPABASE_SERVICE_KEY="<from Supabase Dashboard → Settings → API → service_role>" \
  SUPABASE_URL="https://awquqcirxtfhzabgovdh.supabase.co" \
  REDIS_URL="rediss://:<REDIS_PASSWORD>@redis-17404.c276.us-east-1-2.ec2.cloud.redislabs.com:17404" \
  ANTHROPIC_API_KEY="<sk-ant-...>"

# 3. Deploy
fly deploy --app nkaizen-api

# 4. Verify
fly logs --app nkaizen-api
curl https://nkaizen-api.fly.dev/health
```

## First-Time Frontend Deploy

```bash
cd main-project/frontend

# Build first
npm run build

fly launch --copy-config --no-deploy --name nkaizen-web --region bom
fly deploy --app nkaizen-web
```

## Secret Rotation (run after Atlas/Redis/Supabase password change)

```bash
fly secrets set --app nkaizen-api \
  MONGO_URI="mongodb+srv://Nkaizen_DB:<NEW_PASS>@..." \
  SUPABASE_SERVICE_KEY="<new key>" \
  REDIS_URL="rediss://:<new pass>@..."

# JWT rotation (forces all existing tokens to expire — users must re-login)
fly secrets set --app nkaizen-api \
  JWT_SECRET=$(openssl rand -hex 32) \
  JWT_REFRESH_SECRET=$(openssl rand -hex 32)
```

## Security Rules

- **NEVER** put secrets in `fly.toml` `[env]` section — use `fly secrets set`
- Secrets are encrypted at rest by Fly and injected as env vars at runtime
- `MOCK_DATA=false` is hardcoded in `fly.toml` [env] — this is intentional
- `NODE_ENV=production` triggers the production boot guard in app.js which
  refuses to start if JWT_SECRET is missing/placeholder/short

## Verify Current Secrets (names only, values are hidden)

```bash
fly secrets list --app nkaizen-api
```
