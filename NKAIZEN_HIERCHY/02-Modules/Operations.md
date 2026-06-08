---
tags: [module]
---

# Operations Module

## Purpose

Manages Non-IT service delivery — site deployment, shift scheduling, and guard/driver allocation.

## Key Features

- Site management (client locations)
- Shift scheduling and rotation
- Employee deployment to sites
- Incident reporting at sites
- Attendance verification at site level

## Core Entities

| Entity | Description |
|--------|-------------|
| Site | Client location requiring service coverage |
| Shift | Time slot and headcount requirement at a site |
| Deployment | Assignment of employee to site+shift |
| Incident | On-site incident report |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/ops/sites` | List all sites |
| POST | `/api/v1/ops/sites` | Create site |
| GET | `/api/v1/ops/sites/:id` | Site details + deployment |
| POST | `/api/v1/ops/shifts` | Create shift |
| POST | `/api/v1/ops/deployments` | Deploy employee to site |
| GET | `/api/v1/ops/deployments` | Active deployments |
| POST | `/api/v1/ops/incidents` | Log incident |
| GET | `/api/v1/ops/incidents` | List incidents |

## Roles with Access

`ops_mgr`, `admin`, `super_admin`, `master`, site supervisors

## Division

Non-IT only — security guards, facility staff, transport

[[Modules|← Modules]]
