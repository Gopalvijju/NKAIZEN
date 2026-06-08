---
tags: [module]
---

# Assets Module

## Purpose

Tracks company-owned and client-site assets — equipment, tools, furniture, and devices — with assignment and condition history.

## Key Features

- Asset registration and categorization
- Assignment to employees or sites
- Condition tracking (new / good / fair / damaged / retired)
- Audit trail of movements and assignments
- Depreciation tracking (planned)

## Core Entities

| Entity | Description |
|--------|-------------|
| Asset | Physical item record (serial number, category, value) |
| Assignment | Linking an asset to an employee or site |
| AssetAudit | Movement / condition change log entry |

## Asset Categories

- **IT Equipment** — laptops, phones, tablets, printers
- **Security Equipment** — CCTV, metal detectors, handheld devices
- **Facility Equipment** — cleaning machines, tools
- **Furniture** — chairs, desks (client-provided or company)
- **Vehicles** → tracked separately in [[Fleet]] module

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/assets` | List assets with filters |
| POST | `/api/v1/assets` | Register new asset |
| GET | `/api/v1/assets/:id` | Asset detail + assignment history |
| PUT | `/api/v1/assets/:id` | Update asset / change condition |
| POST | `/api/v1/assets/:id/assign` | Assign to employee or site |
| POST | `/api/v1/assets/:id/return` | Record return |

## Roles with Access

`ops_mgr`, `hr_mgr`, `admin`, `super_admin`, `master`

## Status

🟡 **Partial** — CRUD and assignment implemented. Depreciation and bulk import pending.

[[Modules|← Modules]]
