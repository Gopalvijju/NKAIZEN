---
tags: [dev-setup, config, environment]
---

# Environment Variables

Copy `.env.example` → `.env` in the backend. **Never commit `.env`.**

## Minimum Required (Dev)

```env
NODE_ENV=development
PORT=3000
JWT_SECRET=any-local-secret
JWT_REFRESH_SECRET=any-local-refresh-secret
```

MongoDB, PostgreSQL, and Redis are **not required in dev** — mock data middleware handles everything when MongoDB is disconnected.

## Full Config Reference

```env
# Server
NODE_ENV=development        # development | test | production
PORT=3000

# Auth
JWT_SECRET=your-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# MongoDB
MONGODB_URI=mongodb://localhost:27017/nkaizen
# Or Atlas: mongodb+srv://user:pass@cluster.mongodb.net/nkaizen

# PostgreSQL (Supabase)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key

# Redis
REDIS_URL=redis://localhost:6379

# Feature Flags
LITE_MODE=true              # Skip heavy initializations
MOCK_DATA=true              # Force mock data even if DB is connected

# Email (for password reset etc.)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@nkaizen.com
SMTP_PASS=your-app-password
```

## Test Environment

In `NODE_ENV=test`:
- Payroll router is replaced with a no-op middleware in `app.js`
- Tests create their own router instances via `createRouter()` DI
- Mock DB calls via `jest.mock()`

[[Dev Setup|← Dev Setup]]
