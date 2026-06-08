---
tags: [module]
---

# Compliance Module

## Purpose

Manages Indian statutory compliance filings, license renewals, and legal document tracking for the organisation.

## Key Features

- PF/ESI challan generation (linked to [[Payroll]] data)
- Professional Tax filing tracking
- Labour Welfare Fund remittance
- License and certificate expiry alerts
- Document repository for compliance proofs

## Statutory Filings Tracked

| Filing | Frequency | Due Date |
|--------|-----------|----------|
| PF ECR (Electronic Challan cum Return) | Monthly | 15th of following month |
| ESI Contribution | Monthly | 15th of following month |
| Professional Tax | Monthly / Quarterly | State-specific |
| LWF Remittance | Half-yearly / Annual | MH: June+Dec, others: Dec |
| TDS (Form 24Q) | Quarterly | 31st after quarter end |
| Annual PF Return (Form 3A/6A) | Annual | 30 April |

## Licenses & Certificates

- **Shop & Establishment Act** license (per branch)
- **Labour License** (for contract staffing)
- **Security Agency License** (Non-IT division)
- **Vehicle Road Tax & Insurance** → tracked in [[Fleet]]

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/compliance/filings` | List compliance filings |
| POST | `/api/v1/compliance/filings` | Create/log a filing |
| GET | `/api/v1/compliance/licenses` | List licenses with expiry dates |
| POST | `/api/v1/compliance/licenses` | Add license record |
| GET | `/api/v1/compliance/alerts` | Upcoming expiry alerts |

## Roles with Access

`finance_mgr`, `hr_mgr`, `admin`, `super_admin`, `master`

## Status

🟡 **Planned** — Module scaffold exists. Automated challan generation and e-filing integration are on the roadmap.

## Related

- [[Payroll]] — PayrollRegister data feeds PF/ESI challans
- [[../07-Payroll-Engine/Indian Statutory Calculations]] — rates and rules
- [[../11-Roadmap/Roadmap]] — compliance automation is high priority

[[Modules|← Modules]]
