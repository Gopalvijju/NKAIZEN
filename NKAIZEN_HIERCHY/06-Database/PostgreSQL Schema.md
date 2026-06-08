---
tags: [database, postgresql, schema]
---

# PostgreSQL Schema

Managed via Supabase. Financial and audit data stored here for ACID guarantees.

## Tables

### PayrollRegister

Stores finalized payroll runs. **Immutable after lock.**

```sql
CREATE TABLE payroll_register (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        VARCHAR(50) NOT NULL,
  run_period    VARCHAR(7) NOT NULL,  -- 'YYYY-MM'
  emp_id        VARCHAR(50) NOT NULL,
  
  -- Earnings
  basic         NUMERIC(12,2),
  hra           NUMERIC(12,2),
  allowances    JSONB,
  gross_salary  NUMERIC(12,2),
  
  -- Deductions
  pf_employee   NUMERIC(12,2),
  esi_employee  NUMERIC(12,2),
  lwf_employee  NUMERIC(12,2),
  pt_amount     NUMERIC(12,2),
  tds_amount    NUMERIC(12,2),
  
  -- Employer contributions
  pf_employer   NUMERIC(12,2),
  esi_employer  NUMERIC(12,2),
  lwf_employer  NUMERIC(12,2),
  
  net_pay       NUMERIC(12,2),
  
  -- State
  status        VARCHAR(20) DEFAULT 'draft',  -- draft | locked
  locked_at     TIMESTAMPTZ,
  locked_by     VARCHAR(50),
  
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

### AuditLog

Tamper-evident log of all significant actions.

```sql
CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      VARCHAR(50) NOT NULL,
  user_id     VARCHAR(50) NOT NULL,
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id   VARCHAR(50),
  old_value   JSONB,
  new_value   JSONB,
  ip_address  VARCHAR(45),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### Invoices

```sql
CREATE TABLE invoices (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        VARCHAR(50) NOT NULL,
  client_id     VARCHAR(50) NOT NULL,
  invoice_no    VARCHAR(50) UNIQUE NOT NULL,
  amount        NUMERIC(12,2),
  gst_amount    NUMERIC(12,2),
  total_amount  NUMERIC(12,2),
  status        VARCHAR(20) DEFAULT 'draft',
  due_date      DATE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
```

[[Database|← Database]]
