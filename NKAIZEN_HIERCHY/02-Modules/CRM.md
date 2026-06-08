---
tags: [module]
---

# CRM Module

## Purpose

Manages the sales pipeline — from lead capture through client conversion — for both IT and Non-IT service sales.

## Key Features

- Lead management and pipeline tracking
- Client account management
- Contact management
- Lead-to-client conversion workflow
- Sales activity logging

## Pipeline Stages

```
Lead Captured → Qualified → Proposal Sent → Negotiation → Won / Lost
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/crm/leads` | List leads with pipeline filter |
| POST | `/api/v1/crm/leads` | Create new lead |
| PUT | `/api/v1/crm/leads/:id` | Update lead / move stage |
| POST | `/api/v1/crm/leads/:id/convert` | Convert lead to client |
| GET | `/api/v1/crm/clients` | List clients |
| POST | `/api/v1/crm/clients` | Create client manually |
| GET | `/api/v1/crm/contacts` | List contacts |
| POST | `/api/v1/crm/contacts` | Create contact |

## Roles with Access

`sales_mgr`, `admin`, `super_admin`, `master`, `gm`

## Frontend

- `features/crm/` — Pipeline board, lead list, client directory
- Service: `core/services/crm.service.ts`

## Related

- [[HR]] — lead conversion can trigger employee onboarding for the new client site
- [[Operations]] — won clients become sites requiring deployment planning

[[Modules|← Modules]]
