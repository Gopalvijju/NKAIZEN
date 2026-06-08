---
tags: [dev-setup, onboarding]
aliases: [Quickstart, Setup Guide]
---

# Getting Started

Get NKAIZEN running locally in under 5 minutes.

## Prerequisites

- Node.js 20+
- npm 9+
- MongoDB (optional — mock data works without it)

## 1. Clone & Navigate

```bash
# The project lives at:
cd "/Users/whiskeycavalier/Desktop/NKAIZEN_NON IT "
# Note: trailing space in directory name
```

## 2. Backend Setup

```bash
cd main-project/backend

# Install dependencies
npm install

# Create .env (minimum required)
cat > .env << 'EOF'
NODE_ENV=development
PORT=3000
JWT_SECRET=local-dev-secret
JWT_REFRESH_SECRET=local-dev-refresh-secret
EOF

# Start (no DB required)
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js
```

✅ Backend running at `http://localhost:3000/api/v1`

## 3. Frontend Setup

```bash
# New terminal tab
cd main-project/frontend

npm install
npm start
```

✅ Frontend running at `http://localhost:4200`

## 4. Verify It Works

```bash
# Should return mock employee list
curl http://localhost:3000/api/v1/hr/employees \
  -H "Authorization: Bearer mock-token"
```

Open `http://localhost:4200` and log in with:
- Email: `admin@nkaizen.com` / Password: `Admin@123`

## 5. What You Can Skip (in Dev)

| Service | Required? | Notes |
|---------|-----------|-------|
| MongoDB | ❌ No | Mock data intercepts when disconnected |
| PostgreSQL | ❌ No | Payroll runs won't persist, but API works |
| Redis | ❌ No | Socket.IO works single-instance without it |

## Next Steps

- [[Commands Reference]] — all npm scripts
- [[Environment Variables]] — full `.env` reference
- [[../01-Architecture/Mock Data System]] — understand the mock system
- [[../08-Auth-RBAC/Authentication Flow]] — understand auth in dev

[[Dev Setup|← Dev Setup]]
