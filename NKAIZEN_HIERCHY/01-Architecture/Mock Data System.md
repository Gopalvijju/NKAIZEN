---
tags: [architecture, development, mock-data]
see-also: "[[../10-Decisions/ADR-002 Mock Data First]]"
---

# Mock Data System

## How It Works

`src/middleware/mockData.js` is the backbone of offline development. It intercepts all API calls when MongoDB is disconnected, returning realistic in-memory data.

**Trigger condition**: `mongoose.connection.readyState !== 1`

## Adding New Mock Data

### 1. GET endpoint

```javascript
// In mockData.js, add to the mockData object:
mockData['/hr/employees'] = {
  success: true,
  data: [ /* your mock records */ ]
}
```

### 2. POST/PUT endpoint

```javascript
// Inside the POST/PUT handler section:
if (path === '/hr/employees') {
  return res.json({ success: true, data: { id: 'mock-123', ...req.body } })
}
```

### 3. Restart required

Mock data changes require a backend restart — no hot reload for middleware.

## Mock Login Credentials

| Email | Password | Role |
|-------|----------|------|
| `admin@nkaizen.com` | `Admin@123` | `super_admin` |
| `hr_mgr@nkaizen.com` | `HrMgr@123` | `hr_mgr` |
| `sales_mgr@nkaizen.com` | `Sales@123` | `sales_mgr` |
| `employee@nkaizen.com` | `Emp@123` | `employee` |
| `master_admin` | `Google123` | `master` (Core Admin) |
| any email | `Welcome@XXXX` | sets `mustChangePassword: true` |

## Mock Token Auth

In `NODE_ENV=development`:
- Any `Authorization: Bearer mock-*` token is accepted without JWT verification
- Injected user: `{ role: 'master', orgId: 'ORG-001' }`
- For employee role testing: `mock-token-employee-{empId}`

[[Architecture|← Architecture]]
