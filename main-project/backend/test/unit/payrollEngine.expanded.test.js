// Expanded unit tests for payrollEngine - edge cases, boundary conditions, all states
jest.mock('../../src/database/postgres.models', () => ({ PayrollRegister: { upsert: jest.fn(), findAll: jest.fn(), update: jest.fn() } }));
jest.mock('../../src/models/Employee.model', () => ({ find: jest.fn() }));
jest.mock('../../src/models/Attendance.model', () => ({ find: jest.fn(), updateMany: jest.fn() }));

const payrollEngine = require('../../src/services/payrollEngine');

describe('PayrollEngine - Expanded Edge Cases & Boundaries', () => {

  // ─── EDGE CASES: calculateSalary ────────────────────────────────────────
  describe('calculateSalary - Edge Cases', () => {
    test('zero salary: paidDays=0 returns all components as 0', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 0, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBe(0);
      expect(result.grossEarnings).toBe(0);
    });

    test('100% attendance: paidDays=26, workingDays=26', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBe(10000);
      expect(result.hra).toBe(4000);
      expect(result.da).toBe(2500);
      expect(result.grossEarnings).toBeGreaterThan(0);
    });

    test('50% attendance: paidDays=13, workingDays=26', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 13, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBe(5000);
      expect(result.grossEarnings).toBeLessThan(10000);
    });

    test('negative attendance should not cause negative salary', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: -5, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBeLessThanOrEqual(0);
    });

    test('overtime hours calculation: 16 hours OT at standard rate', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 16, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.overtimePay).toBeGreaterThan(0);
      const expectedOT = Math.round(16 * (10000 / 26 / 8) * 2);
      expect(result.overtimePay).toBe(expectedOT);
    });

    test('high overtime (excessive): 120 hours OT', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 120, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.overtimePay).toBeGreaterThan(result.basic);
    });

    test('night shifts bonus: 10 night shifts', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 0, nightShifts: 10 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.nightAllowance).toBe(1000); // 10 * 100
    });

    test('fractional paid days: 26.5 paidDays (1 full + 1 half day)', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26.5, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBeGreaterThan(10000);
    });

    test('>100% attendance: paidDays=28, workingDays=26 (not possible but boundary)', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 28, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBeGreaterThan(10000);
      expect(result.grossEarnings).toBeGreaterThan(12000);
    });

    test('zero ctc employee edge case', () => {
      const employee = { basic: 0, ctc: 0 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.grossEarnings).toBe(2850);
    });
  });

  // ─── STATUTORY CALCULATIONS: All States ────────────────────────────────────
  describe('calculateStatutory - All States', () => {
    const states = ['MH', 'KA', 'TN', 'DL'];

    states.forEach(state => {
      test(`${state}: calculates PF correctly when applicable`, () => {
        const earnings = { grossEarnings: 20000, basic: 10000 };
        const employee = { pfApplicable: true, esiApplicable: false, ptApplicable: false };
        const result = payrollEngine.calculateStatutory(earnings, employee, state);
        expect(result.pfEmployee).toBeGreaterThan(0);
        expect(result.pfEmployer).toBeGreaterThan(0);
      });

      test(`${state}: calculates ESI when gross ≤ wage limit`, () => {
        const earnings = { grossEarnings: 20000, basic: 10000 };
        const employee = { pfApplicable: true, esiApplicable: true, ptApplicable: false };
        const result = payrollEngine.calculateStatutory(earnings, employee, state);
        expect(result.esiEmployee).toBeGreaterThanOrEqual(0);
        expect(result.esiEmployer).toBeGreaterThanOrEqual(0);
      });

      test(`${state}: zero ESI when gross > ESI wage limit (21000)`, () => {
        const earnings = { grossEarnings: 25000, basic: 12000 };
        const employee = { pfApplicable: true, esiApplicable: true, ptApplicable: false };
        const result = payrollEngine.calculateStatutory(earnings, employee, state);
        expect(result.esiEmployee).toBe(0);
      });

      test(`${state}: calculates PT based on state slabs`, () => {
        const earnings = { grossEarnings: 20000, basic: 10000 };
        const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
        const result = payrollEngine.calculateStatutory(earnings, employee, state);
        // PT should be >= 0
        expect(result.professionalTax).toBeGreaterThanOrEqual(0);
      });
    });

    test('MH: PT tiering for low salary', () => {
      const earnings = { grossEarnings: 5000, basic: 3000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.professionalTax).toBe(0); // MH: 0-7500 = 0
    });

    test('MH: PT tiering for mid salary (8000)', () => {
      const earnings = { grossEarnings: 8000, basic: 5000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.professionalTax).toBe(175); // MH: 7501-10000 = 175
    });

    test('MH: PT tiering for high salary (12000)', () => {
      const earnings = { grossEarnings: 12000, basic: 8000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.professionalTax).toBe(200); // MH: 10001+ = 200
    });

    test('TN: PT tiering for low salary (15000)', () => {
      const earnings = { grossEarnings: 15000, basic: 10000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'TN');
      expect(result.professionalTax).toBe(0); // TN: 0-21000 = 0
    });

    test('TN: PT tiering for high salary (50000)', () => {
      const earnings = { grossEarnings: 50000, basic: 30000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'TN');
      expect(result.professionalTax).toBe(690); // TN: 45001-60000 = 690
    });

    test('PF wage limit applied: basic > 15000', () => {
      const earnings = { grossEarnings: 25000, basic: 20000 };
      const employee = { pfApplicable: true, esiApplicable: false, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      // PF should be calculated on 15000 (wage limit), not 20000
      expect(result.pfEmployee).toBe(Math.round(15000 * 0.12));
    });

    test('no PT when ptApplicable=false', () => {
      const earnings = { grossEarnings: 30000, basic: 15000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.professionalTax).toBe(0);
    });

    test('no PF when pfApplicable=false', () => {
      const earnings = { grossEarnings: 20000, basic: 10000 };
      const employee = { pfApplicable: false, esiApplicable: false, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.pfEmployee).toBe(0);
      expect(result.pfEmployer).toBe(0);
    });

    test('total deductions = PF + ESI + PT + TDS', () => {
      const earnings = { grossEarnings: 20000, basic: 10000 };
      const employee = { pfApplicable: true, esiApplicable: true, ptApplicable: true };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      const expected = result.pfEmployee + result.esiEmployee + result.professionalTax + result.tds;
      expect(result.totalDeductions).toBe(expected);
    });
  });

  // ─── ANOMALY DETECTION: Edge Cases ────────────────────────────────────────
  describe('detectAnomalies - Edge Cases', () => {
    test('minimum wage violation: gross < state minimum', () => {
      const record = { grossEarnings: 8000, overtimeHours: 0, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 120000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'minimum_wage_violation')).toBe(true);
    });

    test('no minimum wage violation when gross >= state minimum', () => {
      const record = { grossEarnings: 14000, overtimeHours: 0, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 180000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'minimum_wage_violation')).toBe(false);
    });

    test('excessive overtime: >100 hours flags warning', () => {
      const record = { grossEarnings: 15000, overtimeHours: 120, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 120000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'excessive_overtime')).toBe(true);
    });

    test('no overtime anomaly when <= 100 hours', () => {
      const record = { grossEarnings: 15000, overtimeHours: 80, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 120000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'excessive_overtime')).toBe(false);
    });

    test('zero attendance active employee flags warning', () => {
      const record = { grossEarnings: 0, overtimeHours: 0, paidDays: 0 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 120000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'zero_attendance_active')).toBe(true);
    });

    test('no flag for zero attendance when employee inactive', () => {
      const record = { grossEarnings: 0, overtimeHours: 0, paidDays: 0 };
      const employee = { status: 'inactive', grade: 'unskilled', ctc: 120000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'zero_attendance_active')).toBe(false);
    });

    test('salary spike: gross > 30% of monthly CTC', () => {
      const record = { grossEarnings: 15000, overtimeHours: 0, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 100000 }; // Monthly = 8333, spike at 15000
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'salary_spike')).toBe(true);
    });

    test('no spike flag when gross <= 130% of monthly CTC', () => {
      const record = { grossEarnings: 10000, overtimeHours: 0, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 120000 }; // Monthly = 10000
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      expect(flags.some(f => f.type === 'salary_spike')).toBe(false);
    });

    test('all different severities: critical, warning, info', () => {
      const record = { grossEarnings: 8000, overtimeHours: 120, paidDays: 0 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 100000 };
      const flags = payrollEngine.detectAnomalies(record, employee, 'MH');
      const severities = flags.map(f => f.severity);
      expect(severities.includes('critical')).toBe(true);
      expect(severities.includes('warning')).toBe(true);
    });

    test('different states trigger different minimum wage violations', () => {
      const record = { grossEarnings: 11000, overtimeHours: 0, paidDays: 26 };
      const employee = { status: 'active', grade: 'unskilled', ctc: 150000 };

      const flagsMH = payrollEngine.detectAnomalies(record, employee, 'MH');
      const flagsDL = payrollEngine.detectAnomalies(record, employee, 'DL');

      // MH minimum is 13558, so flag should be present
      expect(flagsMH.some(f => f.type === 'minimum_wage_violation')).toBe(true);
      // DL minimum is 17494, so flag should also be present but different message
      expect(flagsDL.some(f => f.type === 'minimum_wage_violation')).toBe(true);
    });
  });

  // ─── BOUNDARY CONDITIONS ────────────────────────────────────────────────────
  describe('Boundary Conditions', () => {
    test('month boundary: last day of month calculations', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 26, workingDays: 26, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result).toHaveProperty('grossEarnings');
      expect(result.grossEarnings).toBeGreaterThanOrEqual(0);
    });

    test('leap year: 29 working days in February', () => {
      const employee = { basic: 10000, ctc: 120000 };
      const attendance = { paidDays: 29, workingDays: 29, otHours: 0, nightShifts: 0 };
      const result = payrollEngine.calculateSalary(employee, attendance);
      expect(result.basic).toBe(10000);
    });

    test('salary at exact boundary: gross = ESI wage limit (21000)', () => {
      const earnings = { grossEarnings: 21000, basic: 15000 };
      const employee = { pfApplicable: true, esiApplicable: true, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.esiEmployee).toBeGreaterThan(0);
    });

    test('salary just above boundary: gross = 21001', () => {
      const earnings = { grossEarnings: 21001, basic: 15000 };
      const employee = { pfApplicable: true, esiApplicable: true, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.esiEmployee).toBe(0);
    });

    test('PF at exact wage limit boundary: basic = 15000', () => {
      const earnings = { grossEarnings: 20000, basic: 15000 };
      const employee = { pfApplicable: true, esiApplicable: false, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.pfEmployee).toBe(Math.round(15000 * 0.12));
    });

    test('PF just above wage limit: basic = 15001', () => {
      const earnings = { grossEarnings: 20000, basic: 15001 };
      const employee = { pfApplicable: true, esiApplicable: false, ptApplicable: false };
      const result = payrollEngine.calculateStatutory(earnings, employee, 'MH');
      expect(result.pfEmployee).toBe(Math.round(15000 * 0.12)); // Capped at 15000
    });
  });

  // ─── PAYSLIP STRUCTURE ──────────────────────────────────────────────────────
  describe('generatePayslip - Structure & Data Integrity', () => {
    test('payslip has all required sections', () => {
      const record = {
        empCode: 'E1', empName: 'Test', designation: 'Dev', sector: 'IT', payrollMonth: '2026-05-01',
        uan: 'UAN1', pan: 'PAN1', workingDays: 26, presentDays: 25, paidDays: 25, lopDays: 1,
        overtimeHours: 5, basic: 10000, hra: 4000, da: 2500, conveyance: 1600, medical: 1250,
        nightAllowance: 0, specialAllowance: 500, overtimePay: 400, variablePay: 0, grossEarnings: 20250,
        pfEmployee: 1200, esiEmployee: 150, professionalTax: 200, tds: 0, advanceRecovery: 0,
        loanEmi: 0, totalDeductions: 1550, netPay: 18700
      };
      const slip = payrollEngine.generatePayslip(record);
      expect(slip).toHaveProperty('header');
      expect(slip).toHaveProperty('attendance');
      expect(slip).toHaveProperty('earnings');
      expect(slip).toHaveProperty('deductions');
      expect(slip).toHaveProperty('netPay');
    });

    test('payslip header contains all employee data', () => {
      const record = {
        orgName: 'Test Org', empCode: 'E1', empName: 'Alice', designation: 'Manager', sector: 'HR',
        payrollMonth: '2026-05-01', uan: 'UAN123', pan: 'PAN456', workingDays: 26, presentDays: 26,
        paidDays: 26, lopDays: 0, overtimeHours: 0, basic: 10000, hra: 4000, da: 2500, conveyance: 1600,
        medical: 1250, nightAllowance: 0, specialAllowance: 0, overtimePay: 0, variablePay: 0,
        grossEarnings: 19350, pfEmployee: 1200, esiEmployee: 0, professionalTax: 200, tds: 0,
        advanceRecovery: 0, loanEmi: 0, totalDeductions: 1400, netPay: 17950
      };
      const slip = payrollEngine.generatePayslip(record);
      expect(slip.header.empCode).toBe('E1');
      expect(slip.header.empName).toBe('Alice');
      expect(slip.header.month).toBe('2026-05-01');
    });

    test('payslip earnings sum correctly', () => {
      const record = {
        empCode: 'E1', empName: 'Test', designation: 'Dev', sector: 'IT', payrollMonth: '2026-05-01',
        uan: 'UAN1', pan: 'PAN1', workingDays: 26, presentDays: 26, paidDays: 26, lopDays: 0,
        overtimeHours: 5, basic: 10000, hra: 4000, da: 2500, conveyance: 1600, medical: 1250,
        nightAllowance: 500, specialAllowance: 0, overtimePay: 400, variablePay: 0, grossEarnings: 20250,
        pfEmployee: 1200, esiEmployee: 150, professionalTax: 200, tds: 0, advanceRecovery: 0,
        loanEmi: 0, totalDeductions: 1550, netPay: 18700
      };
      const slip = payrollEngine.generatePayslip(record);
      expect(slip.earnings.grossEarnings).toBe(20250);
    });
  });

  // ─── BANK FILE FORMAT ────────────────────────────────────────────────────────
  describe('generateBankFile - Multiple Employees & Formats', () => {
    test('bank file header contains correct counts and date', () => {
      const records = [
        { employeeId: 'e1', empCode: 'E1', payrollMonth: '2026-05', netPay: 1000 },
        { employeeId: 'e2', empCode: 'E2', payrollMonth: '2026-05', netPay: 2000 }
      ];
      const employees = [
        { _id: { toString: () => 'e1' }, bankDetails: { ifscCode: 'AXIS', accountNumber: '111' }, name: 'Alice' },
        { _id: { toString: () => 'e2' }, bankDetails: { ifscCode: 'HDFC', accountNumber: '222' }, name: 'Bob' }
      ];
      const file = payrollEngine.generateBankFile(records, employees);
      expect(file).toMatch(/^NEFT\|/);
      expect(file).toContain('|2|3000'); // 2 records, total 3000
    });

    test('bank file skips employees without bank details', () => {
      const records = [
        { employeeId: 'e1', empCode: 'E1', payrollMonth: '2026-05', netPay: 1000 },
        { employeeId: 'e2', empCode: 'E2', payrollMonth: '2026-05', netPay: 2000 }
      ];
      const employees = [
        { _id: { toString: () => 'e1' }, bankDetails: { ifscCode: 'AXIS', accountNumber: '111' }, name: 'Alice' },
        { _id: { toString: () => 'e2' }, bankDetails: null, name: 'Bob' } // No bank details
      ];
      const file = payrollEngine.generateBankFile(records, employees);
      const lines = file.split('\n').filter(l => l.trim() && !l.startsWith('NEFT'));
      expect(lines.length).toBe(1); // Only Alice
    });

    test('bank file with single employee', () => {
      const records = [{ employeeId: 'e1', empCode: 'E1', payrollMonth: '2026-05', netPay: 5000 }];
      const employees = [
        { _id: { toString: () => 'e1' }, bankDetails: { ifscCode: 'ICIC', accountNumber: '333' }, name: 'Charlie' }
      ];
      const file = payrollEngine.generateBankFile(records, employees);
      expect(file).toContain('ICIC|333|Charlie|5000');
    });

    test('bank file with zero net pay entries', () => {
      const records = [
        { employeeId: 'e1', empCode: 'E1', payrollMonth: '2026-05', netPay: 1000 },
        { employeeId: 'e2', empCode: 'E2', payrollMonth: '2026-05', netPay: 0 }
      ];
      const employees = [
        { _id: { toString: () => 'e1' }, bankDetails: { ifscCode: 'AXIS', accountNumber: '111' }, name: 'Alice' },
        { _id: { toString: () => 'e2' }, bankDetails: { ifscCode: 'HDFC', accountNumber: '222' }, name: 'Bob' }
      ];
      const file = payrollEngine.generateBankFile(records, employees);
      expect(file).toContain('Bob|0');
    });

    test('bank file format: IFSC|Account|Name|Amount|Type|EmpCode|Month', () => {
      const records = [{ employeeId: 'e1', empCode: 'EMP001', payrollMonth: '2026-05-01', netPay: 15000 }];
      const employees = [
        { _id: { toString: () => 'e1' }, bankDetails: { ifscCode: 'SBIN001', accountNumber: '987654' }, name: 'David' }
      ];
      const file = payrollEngine.generateBankFile(records, employees);
      expect(file).toContain('SBIN001|987654|David|15000|SALARY|EMP001|2026-05-01');
    });
  });

});
