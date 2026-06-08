---
tags: [home, dashboard, moc]
aliases: [Dashboard, Start Here]
created: 2026-05-27
---

# 🏠 NKAIZEN — Project Brain

> **Unified IT + Non-IT workforce management platform for Indian staffing & facility companies**

---

## 🗺️ Maps of Content

| | Section | Core pages |
|--|---------|-----------|
| 📐 | [[01-Architecture/Architecture\|Architecture]] | [[01-Architecture/System Overview\|System Overview]] · [[01-Architecture/Request Lifecycle\|Request Lifecycle]] · [[01-Architecture/Dual Database Design\|Dual DB]] · [[01-Architecture/Mock Data System\|Mock Data]] |
| 🧩 | [[02-Modules/Modules\|Modules]] | [[02-Modules/HR\|HR]] · [[02-Modules/CRM\|CRM]] · [[02-Modules/Payroll\|Payroll]] · [[02-Modules/Operations\|Ops]] · [[02-Modules/Fleet\|Fleet]] · [[02-Modules/Assets\|Assets]] · [[02-Modules/Compliance\|Compliance]] · [[02-Modules/Employee Self-Service\|ESS]] |
| 🔌 | [[03-API/API\|API]] | [[03-API/Auth Endpoints\|Auth]] · [[03-API/HR Endpoints\|HR]] · [[03-API/Payroll Endpoints\|Payroll]] |
| 🖥️ | [[04-Frontend/Frontend\|Frontend]] | [[04-Frontend/Component Architecture\|Components]] · [[04-Frontend/Services\|Services]] · [[04-Frontend/Module Structure\|Modules]] |
| ⚙️ | [[05-Backend/Backend\|Backend]] | [[05-Backend/App Structure\|App Structure]] · [[05-Backend/Middleware Stack\|Middleware]] · [[05-Backend/Services\|Services]] |
| 🗄️ | [[06-Database/Database\|Database]] | [[06-Database/MongoDB Models\|MongoDB]] · [[06-Database/PostgreSQL Schema\|PostgreSQL]] · [[06-Database/Redis Usage\|Redis]] |
| 💰 | [[07-Payroll-Engine/Payroll Engine\|Payroll Engine]] | [[07-Payroll-Engine/Indian Statutory Calculations\|Statutory Rules]] · [[07-Payroll-Engine/TDS Calculation\|TDS]] · [[07-Payroll-Engine/LWF State Rules\|LWF]] |
| 🔐 | [[08-Auth-RBAC/Auth & RBAC\|Auth & RBAC]] | [[08-Auth-RBAC/Authentication Flow\|Auth Flow]] · [[08-Auth-RBAC/Roles and Permissions\|Roles]] |
| 🛠️ | [[09-Dev-Setup/Dev Setup\|Dev Setup]] | [[09-Dev-Setup/Commands Reference\|Commands]] · [[09-Dev-Setup/Getting Started\|Getting Started]] · [[09-Dev-Setup/Environment Variables\|Env Vars]] |
| 📋 | [[10-Decisions/Decisions|Decisions]] | [[10-Decisions/ADR-001 Dual Database|ADR-001]] · [[10-Decisions/ADR-002 Mock Data First|ADR-002]] · [[10-Decisions/ADR-003 Inline Components|ADR-003]] · [[10-Decisions/ADR-004 Payroll Factory Pattern|ADR-004]] |
| 🗓️ | [[11-Roadmap/Roadmap\|Roadmap]] | Backlog · Milestones |
| 👥 | [[12-Team/Team\|Team]] | Onboarding checklist |
| 📝 | [[13-Meetings/Meetings\|Meetings]] | Notes · Action items |
| 🏃 | [[14-Sprints/Sprints\|Sprints]] | Planning · Retros |

---

## ⚡ Platform Snapshot

```
Frontend  →  Angular 17      localhost:4200
Backend   →  Node.js/Express  localhost:3000/api/v1
Primary DB → MongoDB (Mongoose)
Finance DB → PostgreSQL via Supabase
Cache      → Redis + Socket.IO
```

## 🧭 Start Here If You're New

1. [[01-Architecture/System Overview]] — what the platform is
2. [[01-Architecture/Mock Data System]] — how dev works without a DB
3. [[08-Auth-RBAC/Authentication Flow]] — JWT + mock tokens
4. [[09-Dev-Setup/Getting Started]] — get running in 2 minutes
5. [[04-Frontend/Component Architecture]] — critical Angular rules

---

## 📥 Inbox

Drop raw content in `_raw/` → run `/wiki-ingest` to process it into the vault.
