---
tags: [frontend, angular, components]
---

# Component Architecture

## Inline Template Pattern

All components use **inline templates and inline styles**. This is a hard rule — never create separate `.html` or `.css` files.

```typescript
@Component({
  selector: 'app-employee-list',
  template: `
    <div class="container">
      <h2>Employees</h2>
      <div *ngFor="let emp of employees" class="emp-card">
        {{ emp.name }}
      </div>
    </div>
  `,
  styles: [`
    .container { padding: 24px; }
    .emp-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    /* WRONG: var(--primary-color) */
    /* RIGHT: #2563eb */
  `]
})
export class EmployeeListComponent { }
```

## CSS Rules

| ✅ Correct | ❌ Wrong |
|-----------|---------|
| `color: #2563eb` | `color: var(--primary)` |
| `.tab.active { }` | `&.active { }` |
| Hex/rgb values | CSS custom properties |
| Flat selectors | Nested SCSS |

## Shared Components (`shared/`)

| Component | Selector | Purpose |
|-----------|----------|---------|
| `kpi-card` | `app-kpi-card` | Dashboard metric cards |
| `data-table` | `app-data-table` | Reusable sortable table |
| `pipeline` | `app-pipeline` | Kanban pipeline board |
| `sidebar` | `app-sidebar` | Navigation sidebar |
| `topbar` | `app-topbar` | Top navigation bar |
| `chip` | `app-chip` | Status/tag chips |
| `alert-banner` | `app-alert-banner` | Dismissible alerts |
| `progress-bar` | `app-progress-bar` | Progress indicator |
| `face-scan` | `app-face-scan` | Camera-based attendance |

## Feature Modules (Lazy-Loaded)

Each feature lives at `features/{module}/`:
- `{module}.module.ts` — NgModule declaration
- `{module}.component.ts` — root component with routing
- `{module}-routing.module.ts` — child routes
- Sub-components inline in the same or child components

[[Frontend|← Frontend]]
