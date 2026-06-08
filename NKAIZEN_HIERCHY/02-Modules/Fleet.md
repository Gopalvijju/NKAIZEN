---
tags: [module]
---

# Fleet Module

## Purpose

Tracks company vehicles used in transport/logistics Non-IT divisions — vehicle registry, trip management, and maintenance scheduling.

## Key Features

- Vehicle registration and tracking
- Trip logging (route, driver, start/end odometer)
- Maintenance schedule and history
- Driver assignment to vehicles
- Fuel log tracking

## Core Entities

| Entity | Description |
|--------|-------------|
| Vehicle | Company vehicle record |
| Trip | Individual trip log |
| Maintenance | Scheduled/completed maintenance record |
| FuelLog | Fuel consumption record |

## Status

🟡 **Partial** — Core vehicle CRUD and trip logging implemented. Real-time GPS tracking not yet integrated.

## Related

- [[HR]] — drivers are employees; references `empId`
- [[Operations]] — transport trips tied to site assignments

[[Modules|← Modules]]
