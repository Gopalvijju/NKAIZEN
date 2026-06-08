---
tags: [payroll, lwf, compliance]
---

# LWF State Rules

Labour Welfare Fund (LWF) is a state-specific deduction. NKAIZEN supports 4 states currently.

## Supported States

| State | Employee Contribution | Employer Contribution | Deduction Months |
|-------|----------------------|----------------------|-----------------|
| **Maharashtra (MH)** | ₹6 | ₹12 | June, December |
| **Karnataka (KA)** | ₹20 | ₹40 | December only |
| **Tamil Nadu (TN)** | ₹10 | ₹20 | December only |
| **Delhi (DL)** | ₹0.75 | ₹1.50 | December only |

## How the Engine Uses This

```javascript
// In payrollEngine.js
function computeLWF(employee, period) {
  const month = new Date(period + '-01').getMonth() + 1  // 1-12
  const state = employee.state  // MH | KA | TN | DL

  const rules = LWF_RULES[state]
  if (!rules) return { employee: 0, employer: 0 }

  const isDeductionMonth = rules.months.includes(month)
  if (!isDeductionMonth) return { employee: 0, employer: 0 }

  return { employee: rules.employee, employer: rules.employer }
}
```

## Adding a New State

1. Add state entry to `LWF_RULES` constant in `payrollEngine.js`
2. Add mock data entry for the state
3. Add test case in `test/unit/payrollEngine.test.js`
4. Update this page

## Pending States

- Gujarat (GJ), Andhra Pradesh (AP), Telangana (TS) — not yet implemented
- These are on the [[../11-Roadmap/Roadmap]] compliance backlog

[[Payroll Engine|← Payroll Engine]]
