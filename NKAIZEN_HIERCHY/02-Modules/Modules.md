---
tags: [moc, modules]
aliases: [Modules Index, Feature Modules]
---

# 🧩 Modules

NKAIZEN is built as lazy-loaded feature modules. Each serves a specific business domain.

## Module Map

| Module | URL | Division | Status |
|--------|-----|----------|--------|
| [[CRM]] | `/crm` | Both | 🟢 Active |
| [[HR]] | `/hr` | Both | 🟢 Active |
| [[Payroll]] | `/payroll` | Both | 🟢 Active |
| [[Operations]] | `/ops` | Non-IT | 🟢 Active |
| [[Fleet]] | `/fleet` | Non-IT | 🟡 Partial |
| [[Assets]] | `/assets` | Both | 🟡 Partial |
| [[Compliance]] | `/compliance` | Both | 🟡 Planned |
| [[Employee Self-Service]] | `/me` | Both | 🟢 Active |

## Standard Module Structure

```
Backend
  src/routes/{module}.routes.js
  src/controllers/{module}.controller.js
  src/services/{module}.service.js
  src/models/{Entity}.model.js

Frontend
  features/{module}/{module}.module.ts        ← lazy-loaded NgModule
  features/{module}/{module}.component.ts     ← inline template + inline styles
  features/{module}/{module}-routing.module.ts
  core/services/{module}.service.ts           ← wraps ApiService
```

## Dependency Graph

```
CRM ──────────► HR (lead → client triggers employee onboarding)
HR ───────────► Payroll (employee data feeds monthly payroll run)
HR ───────────► Auth (employee create auto-creates User account)
Operations ───► HR (site deployment references employee records)
Fleet ────────► HR (driver assignments reference employee records)
Compliance ───► Payroll (statutory filing uses PayrollRegister data)
```

[[HOME|← Home]]
