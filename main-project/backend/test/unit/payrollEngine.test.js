// Unit tests for payrollEngine core functions
jest.mock('../../src/database/postgres.models', () => ({ PayrollRegister: { upsert: jest.fn(), findAll: jest.fn(), update: jest.fn() } }));
jest.mock('../../src/models/Employee.model', () => ({ find: jest.fn() }));
jest.mock('../../src/models/Attendance.model', () => ({ find: jest.fn(), updateMany: jest.fn() }));

const payrollEngine = require('../../src/services/payrollEngine');

describe('PayrollEngine unit tests', () => {
  test('generatePayslip returns expected structure', () => {
    const record = {
      empCode: 'E1', empName: 'Alice', designation: 'Clerk', sector: 'Admin', payrollMonth: '2026-05-01',
      uan: 'UAN123', pan: 'PAN123', workingDays: 26, presentDays: 26, paidDays: 26, lopDays: 0, overtimeHours: 0,
      basic: 10000, hra: 4000, da: 2500, conveyance: 1600, medical: 1250, nightAllowance: 0, specialAllowance: 0, overtimePay: 0, variablePay: 0,
      grossEarnings: 19350, pfEmployee: 1200, esiEmployee: 0, professionalTax: 200, tds: 0, advanceRecovery: 0, loanEmi: 0, totalDeductions: 1400, netPay: 17950
    };

    const slip = payrollEngine.generatePayslip(record);
    expect(slip).toHaveProperty('header');
    expect(slip.header.empCode).toBe('E1');
    expect(slip.earnings.grossEarnings).toBe(record.grossEarnings);
    expect(slip.netPay).toBe(record.netPay);
  });

  test('generateBankFile creates NEFT lines for employees with bank details', () => {
    const payrollRecords = [
      { employeeId: 'emp-1', empCode: 'E1', payrollMonth: '2026-05-01', netPay: 1000 },
      { employeeId: 'emp-2', empCode: 'E2', payrollMonth: '2026-05-01', netPay: 2000 }
    ];

    const employees = [
      { _id: { toString: () => 'emp-1' }, bankDetails: { ifscCode: 'IFSC001', accountNumber: '111' }, name: 'Alice' },
      { _id: { toString: () => 'emp-2' }, bankDetails: { ifscCode: 'IFSC002', accountNumber: '222' }, name: 'Bob' }
    ];

    const file = payrollEngine.generateBankFile(payrollRecords, employees);
    expect(file).toMatch(/^NEFT\|/);
    expect(file).toContain('IFSC001|111|Alice|1000|SALARY|E1|2026-05-01');
    expect(file).toContain('IFSC002|222|Bob|2000|SALARY|E2|2026-05-01');
  });

  describe('Statutory Calculations (Golden Records)', () => {
    test('PF should be capped at 15000 wage limit', () => {
      const earnings = { grossEarnings: 50000, basic: 20000 };
      const employee = { pfApplicable: true };
      const statutory = payrollEngine.calculateStatutory(earnings, employee);
      
      // 12% of 15000 (limit) = 1800
      expect(statutory.pfEmployee).toBe(1800);
      expect(statutory.pfEmployer).toBe(1800);
    });

    test('ESI should be calculated if gross <= 21000', () => {
      const earnings = { grossEarnings: 20000, basic: 10000 };
      const employee = { esiApplicable: true };
      const statutory = payrollEngine.calculateStatutory(earnings, employee);
      
      // 0.75% of 20000 = 150
      expect(statutory.esiEmployee).toBe(150);
      // 3.25% of 20000 = 650
      expect(statutory.esiEmployer).toBe(650);
    });

    test('ESI should be zero if gross > 21000', () => {
      const earnings = { grossEarnings: 25000, basic: 10000 };
      const employee = { esiApplicable: true };
      const statutory = payrollEngine.calculateStatutory(earnings, employee);
      
      expect(statutory.esiEmployee).toBe(0);
    });

    test('Professional Tax (MH) slabs', () => {
      const employee = { ptApplicable: true };
      
      // Slab 1: <= 7500 -> 0
      expect(payrollEngine.calculateStatutory({ grossEarnings: 5000 }, employee, 'MH').professionalTax).toBe(0);
      
      // Slab 2: 7501-10000 -> 175
      expect(payrollEngine.calculateStatutory({ grossEarnings: 9000 }, employee, 'MH').professionalTax).toBe(175);
      
      // Slab 3: > 10000 -> 200
      expect(payrollEngine.calculateStatutory({ grossEarnings: 15000 }, employee, 'MH').professionalTax).toBe(200);
    });
  });

  describe('Anomaly Detection', () => {
    test('should flag minimum wage violation', () => {
      const record = { grossEarnings: 10000 };
      const employee = { grade: 'unskilled' };
      const anomalies = payrollEngine.detectAnomalies(record, employee, 'MH');
      
      expect(anomalies.some(a => a.type === 'minimum_wage_violation')).toBe(true);
    });

    test('should flag excessive overtime', () => {
      const record = { overtimeHours: 105, grossEarnings: 30000 };
      const employee = { grade: 'skilled' };
      const anomalies = payrollEngine.detectAnomalies(record, employee, 'MH');
      
      expect(anomalies.some(a => a.type === 'excessive_overtime')).toBe(true);
    });
  });
});
