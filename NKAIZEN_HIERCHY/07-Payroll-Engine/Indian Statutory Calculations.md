---
tags: [payroll, statutory, india]
---

# Indian Statutory Calculations

## Provident Fund (PF)

**Wage ceiling**: ₹15,000/month (only wages up to this amount attract PF)

| Contribution | Rate | Notes |
|-------------|------|-------|
| Employee | 12% of Basic | Goes to EPF account |
| Employer | 12% of Basic | Split: 8.33% EPS + 3.67% EPF |

**Example**: Basic = ₹20,000 → PF computed on ₹15,000 cap
- Employee PF = ₹15,000 × 12% = ₹1,800
- Employer PF = ₹15,000 × 12% = ₹1,800

## ESI (Employee State Insurance)

**Applicability**: Gross salary ≤ ₹21,000/month

| Contribution | Rate |
|-------------|------|
| Employee | 0.75% of Gross |
| Employer | 3.25% of Gross |

**Example**: Gross = ₹18,000
- Employee ESI = ₹18,000 × 0.75% = ₹135
- Employer ESI = ₹18,000 × 3.25% = ₹585

## Labour Welfare Fund (LWF)

Deducted specific months of the year. State-specific amounts:

| State | Employee | Employer | Months Deducted |
|-------|----------|----------|----------------|
| Maharashtra (MH) | ₹6 | ₹12 | June, December |
| Karnataka (KA) | ₹20 | ₹40 | December |
| Tamil Nadu (TN) | ₹10 | ₹20 | December |
| Delhi (DL) | ₹0.75 | ₹1.50 | December |

## Professional Tax (PT)

State-specific slab-based tax deducted from salary. Example slabs (MH):

| Monthly Salary | PT |
|---------------|-----|
| Up to ₹7,500 | Nil |
| ₹7,501–₹10,000 | ₹175 |
| Above ₹10,000 | ₹200 (₹300 in February) |

## TDS (Tax Deducted at Source) — FY2026-27 New Regime

**Standard deduction**: ₹75,000

**New regime tax slabs**:

| Income Range | Tax Rate |
|-------------|----------|
| Up to ₹3,00,000 | Nil |
| ₹3,00,001–₹7,00,000 | 5% |
| ₹7,00,001–₹10,00,000 | 10% |
| ₹10,00,001–₹12,00,000 | 15% |
| ₹12,00,001–₹15,00,000 | 20% |
| Above ₹15,00,000 | 30% |

**Rebate u/s 87A**: ₹25,000 for taxable income ≤ ₹7,00,000 (net of standard deduction)

**Cess**: 4% on (income tax + surcharge)

**TDS per month**: Annual projected TDS ÷ 12

## Computation Order in Engine

```
1. Determine applicability (PF/ESI based on wage ceiling)
2. Compute gross salary (Basic + HRA + Allowances)
3. Compute PF (employee + employer)
4. Compute ESI if applicable
5. Compute LWF if deduction month for employee's state
6. Compute PT per state slab
7. Annualize income, apply std deduction, compute TDS
8. Calculate net pay = Gross - (PF_emp + ESI_emp + LWF_emp + PT + TDS)
```

[[Payroll Engine|← Payroll Engine]]
