---
tags: [architecture, multi-tenancy]
---

# Multi-Tenancy

NKAIZEN uses **orgId-based tenant isolation** — every document in MongoDB is scoped to an organisation.

## How It Works

Every MongoDB query includes the caller's `orgId` from the JWT payload:

```javascript
// Always scope queries to the caller's org
Employee.find({ orgId: req.user.orgId })
Site.find({ orgId: req.user.orgId })
Lead.find({ orgId: req.user.orgId, isActive: true })
```

The `orgId` comes from the decoded JWT in `req.user.orgId`. In dev mock mode, `orgId` is always `'ORG-001'`.

## Organisation Structure

```
Organisation (orgId: ORG-001)
├── IT Division
│   ├── Employees (Software/ITES)
│   └── Projects
└── Non-IT Division
    ├── Sites (client locations)
    ├── Employees (guards, drivers, cleaners)
    └── Vehicles
```

## Branch Support

Organizations can have multiple branches. Branch data is stored in the `Organization` model:

```javascript
// Organization.model.js
branches: [{
  branchId: String,
  name: String,
  city: String,
  state: String,
  isHQ: Boolean
}]
```

## Isolation Rules

| Layer | Enforcement |
|-------|-------------|
| API | `req.user.orgId` injected by auth middleware |
| MongoDB | Every `find()`, `findOne()`, `update()` must include `orgId` filter |
| PostgreSQL | `org_id` column on all financial tables |
| Frontend | NgRx/service layer stores `orgId` from JWT decode |

## `master` Role Exception

Users with `role: 'master'` can query across organisations (platform admin use). All other roles are strictly org-scoped.

[[Architecture|← Architecture]] | [[HOME|← Home]]
