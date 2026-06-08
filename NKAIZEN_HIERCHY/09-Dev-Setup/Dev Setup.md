---
tags: [moc, dev-setup, onboarding]
aliases: [Dev Setup Index, Development]
---

# 🛠️ Dev Setup

## Pages in this Section

- [[Getting Started]] — clone, `.env`, run in 5 minutes
- [[Commands Reference]] — all backend + frontend npm commands
- [[Environment Variables]] — full `.env` reference

## TL;DR — 2 Commands

```bash
# Terminal 1 — Backend (no DB needed)
cd "main-project/backend"
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js

# Terminal 2 — Frontend
cd "main-project/frontend"
npm start
```

→ API: `http://localhost:3000/api/v1`  
→ UI: `http://localhost:4200`

Login: `admin@nkaizen.com` / `Admin@123`  
Or use `Authorization: Bearer mock-token` on any API call.

[[HOME|← Home]]
