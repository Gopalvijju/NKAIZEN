---
tags: [dev-setup, commands]
---

# Commands Reference

## Backend (`main-project/backend/`)

```bash
# Dev — no real DB needed
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js

# Dev with auto-reload
npm run dev

# Tests
npm test                    # all tests (no coverage)
npm run test:cover          # with coverage report
npm run test:watch          # watch mode

# Single test file
npx jest test/integration.hr.employee-portal.test.js
npx jest test/unit/payrollEngine.test.js

# Database
node src/database/seedUsers.js    # seed initial users
node src/database/migrate.js       # run migrations

# Load test (staging only!)
npm run load-test
```

## Frontend (`main-project/frontend/`)

```bash
npm start          # dev server on localhost:4200
npm run build      # production build
npx ng build       # verify compilation (check for TS/Angular errors)
```

## Git

```bash
git status
git add -A && git commit -m "feat: your message"
git push origin main
```

## Coverage Thresholds

```
Global:          40% statements
payrollEngine.js: 50% statements (stricter)
```

## Useful Test Patterns

```bash
# Run tests matching a pattern
npx jest --testNamePattern="payroll"

# Run in verbose mode
npx jest --verbose

# Update snapshots
npx jest --updateSnapshot
```

[[Dev Setup|← Dev Setup]]
