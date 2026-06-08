---
tags: [moc, auth, rbac, security]
aliases: [Auth Index, RBAC Index]
---

# 🔐 Auth & RBAC

## Pages in this Section

- [[Authentication Flow]] — JWT lifecycle, refresh tokens, mock bypass in dev
- [[Roles and Permissions]] — 6-level role hierarchy + module permission matrix

## Role Quick Reference

| Level | Roles | Scope |
|-------|-------|-------|
| 0 | `master`, `super_admin` | Full platform (cross-org for `master`) |
| 1 | `admin`, `ceo`, `cto`, `gm` | Org-wide |
| 2 | `hr_mgr`, `sales_mgr`, `finance_mgr`, `ops_mgr` | Department |
| 3 | Site supervisors | Site-level |
| 4 | `employee`, `security_guard`, `driver` | Self only (`/me`) |
| 5 | `vendor`, `client_external` | External (limited) |

## Config Location

`src/config/roles.config.js` — role levels + `MODULE_PERMISSIONS` map.

[[HOME|← Home]]
