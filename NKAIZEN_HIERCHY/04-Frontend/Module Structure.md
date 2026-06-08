---
tags: [frontend, modules, angular]
---

# Frontend Module Structure

## Lazy-Loaded Feature Modules

All feature modules are lazy-loaded via Angular's router. They are listed in `app-routing.module.ts`:

```typescript
const routes: Routes = [
  { path: 'crm',     loadChildren: () => import('./features/crm/crm.module').then(m => m.CrmModule) },
  { path: 'hr',      loadChildren: () => import('./features/hr/hr.module').then(m => m.HrModule) },
  { path: 'payroll', loadChildren: () => import('./features/payroll/payroll.module').then(m => m.PayrollModule) },
  { path: 'ops',     loadChildren: () => import('./features/operations/operations.module').then(m => m.OperationsModule) },
  { path: 'fleet',   loadChildren: () => import('./features/fleet/fleet.module').then(m => m.FleetModule) },
  { path: 'assets',  loadChildren: () => import('./features/assets/assets.module').then(m => m.AssetsModule) },
  { path: 'me',      loadChildren: () => import('./features/me/me.module').then(m => m.MeModule) },
  { path: 'reports', loadChildren: () => import('./features/reports/reports.module').then(m => m.ReportsModule) },
];
```

## Module Anatomy

```
features/hr/
├── hr.module.ts              ← NgModule: declares components, imports SharedModule
├── hr-routing.module.ts      ← child routes within /hr
└── hr.component.ts           ← root component with inline template + inline styles
    (no hr.component.html or hr.component.css — inline only)
```

## Core Module

`core/` — singleton services and guards, imported once in `AppModule`:

```
core/
├── guards/
│   ├── auth.guard.ts         ← redirects unauthenticated users to /login
│   └── role.guard.ts         ← checks role against MODULE_PERMISSIONS
├── interceptors/
│   ├── auth.interceptor.ts   ← adds Bearer token to all requests
│   └── error.interceptor.ts  ← handles 401 (refresh) and 403 (alert)
└── services/
    ├── api.service.ts         ← ALL HTTP calls go through here
    ├── auth.service.ts
    ├── hr.service.ts
    ├── crm.service.ts
    ├── payroll.service.ts
    ├── helpline.service.ts
    └── ...
```

## Shared Module

`shared/` — reusable components, imported in every feature module:

```
shared/
└── components/
    ├── kpi-card/
    ├── data-table/
    ├── pipeline/
    ├── sidebar/
    ├── topbar/
    ├── chip/
    ├── alert-banner/
    ├── progress-bar/
    └── face-scan/
```

[[Frontend|← Frontend]]
