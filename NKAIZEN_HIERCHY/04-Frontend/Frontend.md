---
tags: [moc, frontend, angular]
aliases: [Frontend Index]
---

# 🖥️ Frontend

Angular 17 SPA — `main-project/frontend/src/`

## Pages in this Section

- [[Component Architecture]] — inline template/style rules, shared components
- [[Module Structure]] — lazy-loaded modules, core module, routing
- [[Services]] — ApiService, domain services, interceptors, env config

## ⚠️ Critical Rules — Never Break

1. **Inline templates only** — never `templateUrl`, never separate `.html`
2. **Inline styles only** — never `styleUrls`, never separate `.css`/`.scss`
3. **Concrete hex colors** — `#2563eb` not `var(--primary)` (no global CSS vars)
4. **Flat CSS selectors** — `.tab.active {}` not `&.active {}` (inline styles don't support nesting)
5. **All HTTP via ApiService** — never call `HttpClient` directly in components

## URL Map

| Path | Module | Role Guard |
|------|--------|-----------|
| `/` | Auth | Public |
| `/dashboard` | Dashboard | Authenticated |
| `/crm` | CRM | `sales_mgr`+ |
| `/hr` | HR | `hr_mgr`+ |
| `/payroll` | Payroll | `finance_mgr`+ |
| `/ops` | Operations | `ops_mgr`+ |
| `/fleet` | Fleet | `ops_mgr`+ |
| `/assets` | Assets | `ops_mgr`+ |
| `/me` | ESS | Any authenticated |
| `/change-password` | Auth | Any authenticated |

## Build Commands

```bash
cd main-project/frontend
npm start          # dev server — localhost:4200
npm run build      # production build
npx ng build       # verify compilation (check for TS errors)
```

[[HOME|← Home]]
