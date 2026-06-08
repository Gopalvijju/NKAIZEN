// Unit tests for the batched payroll orchestration + attendance/summary helpers.
// These exercise runPayroll(), lockAttendance(), getAttendanceSummary() and
// getPayrollSummary() — the DB-facing paths that NODE_ENV=test's no-op payroll
// router makes unreachable via integration tests. Branch-dense by design.

jest.mock('../../src/database/postgres.models', () => ({
  PayrollRegister: { destroy: jest.fn(), bulkCreate: jest.fn(), findAll: jest.fn() }
}));
jest.mock('../../src/models/Employee.model', () => ({ find: jest.fn() }));
jest.mock('../../src/models/Attendance.model', () => ({ find: jest.fn(), updateMany: jest.fn() }));

const { PayrollRegister } = require('../../src/database/postgres.models');
const Employee = require('../../src/models/Employee.model');
const Attendance = require('../../src/models/Attendance.model');
const payrollEngine = require('../../src/services/payrollEngine');

const MONTH = '2026-05';

beforeEach(() => {
  jest.clearAllMocks();
  Attendance.updateMany.mockResolvedValue({ modifiedCount: 3 });
  Attendance.find.mockResolvedValue([]);
  Employee.find.mockResolvedValue([]);
  PayrollRegister.destroy.mockResolvedValue();
  PayrollRegister.bulkCreate.mockResolvedValue();
  PayrollRegister.findAll.mockResolvedValue([]);
});

describe('lockAttendance', () => {
  test('persists lockedBy when it is a valid ObjectId', async () => {
    const res = await payrollEngine.lockAttendance('ORG-001', MONTH, '507f1f77bcf86cd799439011');
    expect(res.lockedRecords).toBe(3);
    const setArg = Attendance.updateMany.mock.calls[0][1].$set;
    expect(setArg.lockedBy).toBe('507f1f77bcf86cd799439011');
    expect(setArg.isLocked).toBe(true);
  });

  test('omits lockedBy when actor is not an ObjectId (system run)', async () => {
    await payrollEngine.lockAttendance('ORG-001', MONTH, 'system');
    const setArg = Attendance.updateMany.mock.calls[0][1].$set;
    expect(setArg.lockedBy).toBeUndefined();
  });
});

describe('getAttendanceSummary', () => {
  test('classifies every attendance status and tallies OT / billed / night shifts', async () => {
    Attendance.find.mockResolvedValue([
      { status: 'present', overtimeHours: 2, isBilled: true, nightShift: true },
      { status: 'on_duty' },
      { status: 'wfh' },
      { status: 'half_day' },
      { status: 'leave', leaveType: 'LOP' },
      { status: 'leave', leaveType: 'PL' },
      { status: 'absent' },
      { status: 'public_holiday' },
      { status: 'weekly_off' }
    ]);

    const s = await payrollEngine.getAttendanceSummary('ORG-001', 'emp1', MONTH);

    // present + on_duty + wfh + leave(non-LOP) + public_holiday + weekly_off = 6
    expect(s.presentDays).toBe(6);
    expect(s.halfDays).toBe(1);
    expect(s.lopDays).toBe(2); // LOP leave + absent
    expect(s.paidDays).toBe(6.5);
    expect(s.otHours).toBe(2);
    expect(s.billedDays).toBe(1);
    expect(s.nightShifts).toBe(1);
    expect(s.workingDays).toBe(31);
  });
});

describe('runPayroll', () => {
  const normalEmp = {
    _id: 'empA', empCode: 'E001', name: 'Alice', division: 'NonIT', sector: 'Security',
    basic: 15000, ctc: 300000, grade: 'skilled', status: 'active',
    pfApplicable: true, esiApplicable: true, ptApplicable: true, siteId: 'site1'
  };
  // Missing empCode/name/division/sector → exercises the NOT-NULL fallback chains,
  // and 0 attendance + active status → trips detectAnomalies (flagged path).
  const flaggedEmp = { _id: 'empB', basic: 5000, ctc: 60000, status: 'active' };

  test('processes a division-specific run, flags anomalies and batch-writes', async () => {
    Employee.find.mockResolvedValue([normalEmp, flaggedEmp]);
    Attendance.find.mockResolvedValue([
      { employeeId: 'empA', status: 'present', overtimeHours: 1 },
      { employeeId: 'empA', status: 'present' }
    ]);

    const results = await payrollEngine.runPayroll('ORG-001', MONTH, 'NonIT', '507f1f77bcf86cd799439011');

    // division !== 'Both' → query is scoped to the division
    expect(Employee.find).toHaveBeenCalledWith(expect.objectContaining({ division: 'NonIT', status: 'active' }));
    expect(results.processed).toBe(2);
    expect(results.flagged).toBeGreaterThanOrEqual(1);
    expect(results.errors).toBe(0);
    expect(results.totalGross).toBeGreaterThan(0);
    expect(PayrollRegister.destroy).toHaveBeenCalledTimes(1);
    expect(PayrollRegister.bulkCreate).toHaveBeenCalledTimes(1);

    // fallback fields applied for the employee missing them
    const written = PayrollRegister.bulkCreate.mock.calls[0][0];
    const bRecord = written.find(r => r.employeeId === 'empB');
    expect(bRecord.empName).toBe('Unknown');
    expect(bRecord.division).toBe('NonIT');
    expect(bRecord.sector).toBe('General');
    expect(bRecord.empCode).toMatch(/^EMP-/);
    expect(bRecord.status).toBe('ai_review'); // flagged
  });

  test("division 'Both' does not scope the employee query by division", async () => {
    Employee.find.mockResolvedValue([normalEmp]);
    await payrollEngine.runPayroll('ORG-001', MONTH, 'Both', 'system');
    const query = Employee.find.mock.calls[0][0];
    expect(query.division).toBeUndefined();
  });

  test('counts a per-employee compute error without aborting the run', async () => {
    Employee.find.mockResolvedValue([normalEmp]);
    const spy = jest.spyOn(payrollEngine, 'calculateSalary').mockImplementationOnce(() => {
      throw new Error('compute boom');
    });

    const results = await payrollEngine.runPayroll('ORG-001', MONTH, 'NonIT', 'system');

    expect(results.errors).toBe(1);
    expect(results.processed).toBe(0);
    expect(PayrollRegister.bulkCreate).not.toHaveBeenCalled(); // no records to write
    spy.mockRestore();
  });

  test('handles a bulk-write failure by counting errors', async () => {
    Employee.find.mockResolvedValue([normalEmp]);
    PayrollRegister.bulkCreate.mockRejectedValueOnce(new Error('db down'));

    const results = await payrollEngine.runPayroll('ORG-001', MONTH, 'NonIT', 'system');

    expect(results.errors).toBeGreaterThanOrEqual(1);
    expect(results.processed).toBe(0);
  });

  test('skips the write path entirely when there are no employees', async () => {
    Employee.find.mockResolvedValue([]);
    const results = await payrollEngine.runPayroll('ORG-001', MONTH, 'NonIT', 'system');
    expect(results.processed).toBe(0);
    expect(PayrollRegister.destroy).not.toHaveBeenCalled();
    expect(PayrollRegister.bulkCreate).not.toHaveBeenCalled();
  });
});

describe('getPayrollSummary', () => {
  test('aggregates totals, division and status breakdowns', async () => {
    PayrollRegister.findAll.mockResolvedValue([
      { division: 'NonIT', status: 'draft', grossEarnings: '20000', netPay: '17000', pfEmployee: '1800', pfEmployer: '1800', esiEmployee: '150', esiEmployer: '650' },
      { division: 'IT', status: 'ai_review', grossEarnings: '50000', netPay: '44000', pfEmployee: '1800', pfEmployer: '1800', esiEmployee: '0', esiEmployer: '0' }
    ]);

    const summary = await payrollEngine.getPayrollSummary('ORG-001', MONTH);

    expect(summary.total).toBe(2);
    expect(summary.byDivision).toEqual({ NonIT: 1, IT: 1 });
    expect(summary.byStatus).toEqual({ draft: 1, ai_review: 1 });
    expect(summary.totals.grossEarnings).toBe(70000);
    expect(summary.totals.netPay).toBe(61000);
    expect(summary.totals.pfTotal).toBe(7200);
    expect(summary.totals.esiTotal).toBe(800);
  });
});
