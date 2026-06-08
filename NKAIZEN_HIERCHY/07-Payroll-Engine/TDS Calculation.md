---
tags: [payroll, tds, tax]
---

# TDS Calculation

Tax Deducted at Source under the **FY2026-27 New Regime**.

## Step-by-Step Computation

```
1. Annual Gross Salary = Monthly Gross × 12 (projected)
2. Less: Standard Deduction = ₹75,000
   → Taxable Income = Annual Gross - ₹75,000

3. Apply New Regime Slabs (see table below)
   → Annual Tax Before Rebate

4. Check Rebate u/s 87A:
   - If Taxable Income ≤ ₹7,00,000 → Rebate = min(tax, ₹25,000)
   → Annual Tax After Rebate = Annual Tax - Rebate (≥ 0)

5. Surcharge (if applicable):
   - Income > ₹50L: 10% | > ₹1Cr: 15% | > ₹2Cr: 25% | > ₹5Cr: 37%

6. Add Health & Education Cess: 4% of (tax + surcharge)
   → Final Annual Tax

7. Monthly TDS = Final Annual Tax ÷ 12
```

## New Regime Slabs — FY2026-27

| Taxable Income | Rate |
|---------------|------|
| Up to ₹3,00,000 | Nil |
| ₹3,00,001 – ₹7,00,000 | 5% |
| ₹7,00,001 – ₹10,00,000 | 10% |
| ₹10,00,001 – ₹12,00,000 | 15% |
| ₹12,00,001 – ₹15,00,000 | 20% |
| Above ₹15,00,000 | 30% |

## Example

Employee: Annual CTC = ₹9,60,000 (₹80,000/month gross)

```
Annual Gross         = ₹9,60,000
Less Std Deduction   = ₹75,000
Taxable Income       = ₹8,85,000

Tax on ₹3L–₹7L      = ₹4,00,000 × 5% = ₹20,000
Tax on ₹7L–₹8.85L   = ₹1,85,000 × 10% = ₹18,500
Tax Before Rebate    = ₹38,500

Rebate u/s 87A       = ₹0 (income > ₹7L)
Cess (4%)            = ₹38,500 × 4% = ₹1,540

Annual TDS           = ₹40,040
Monthly TDS          = ₹40,040 ÷ 12 = ₹3,337
```

## Code Location

`src/services/payrollEngine.js` → `computeTDS(employee, period)`

Tests: `test/unit/payrollEngine.test.js` (coverage floor: 50%)

[[Payroll Engine|← Payroll Engine]]
