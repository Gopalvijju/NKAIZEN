---
tags: [auth, security]
---

# Roles and Permissions

## Role Hierarchy

Roles are defined in `src/config/roles.config.js` with numeric levels:

| Level | Role | Description |
|-------|------|-------------|
| **0** | `master` | Platform owner — bypasses all checks |
| **0** | `super_admin` | Org super admin — full org access |
| **1** | `admin` | Org admin |
| **1** | `ceo` | CEO view |
| **1** | `cto` | CTO view |
| **1** | `gm` | General Manager |
| **2** | `hr_mgr` | HR Manager — manages HR + Payroll modules |
| **2** | `sales_mgr` | Sales Manager — manages CRM module |
| **2** | `finance_mgr` | Finance Manager — manages Payroll + invoices |
| **2** | `ops_mgr` | Operations Manager — manages Ops + Fleet |
| **3** | Site supervisors | Site-level access |
| **4** | `employee` | Employee self-service only (`/me`) |
| **4** | `security_guard` | Non-IT employee |
| **4** | `driver` | Transport employee |
| **5** | `vendor` | External vendor limited access |
| **5** | `client_external` | Client portal access |

## Module Permissions (`MODULE_PERMISSIONS`)

| Module | Allowed Roles |
|--------|--------------|
| CRM | `master`, `super_admin`, `admin`, `gm`, `ceo`, `sales_mgr` |
| HR | `master`, `super_admin`, `admin`, `gm`, `hr_mgr` |
| PAYROLL | `master`, `super_admin`, `admin`, `finance_mgr`, `hr_mgr` |
| OPERATIONS | `master`, `super_admin`, `admin`, `ops_mgr`, supervisors |
| FLEET | `master`, `super_admin`, `admin`, `ops_mgr` |
| ASSETS | `master`, `super_admin`, `admin`, `ops_mgr`, `hr_mgr` |
| COMPLIANCE | `master`, `super_admin`, `admin`, `finance_mgr`, `hr_mgr` |
| ME (ESS) | All authenticated users |

## Permission Check Pattern

```javascript
// In middleware or controller:
if (!MODULE_PERMISSIONS['CRM'].includes(req.user.role)) {
  return res.status(403).json({ error: 'Insufficient permissions' })
}
```

[[Auth & RBAC|← Auth & RBAC]]
