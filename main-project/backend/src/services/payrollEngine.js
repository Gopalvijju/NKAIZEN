const mongoose = require('mongoose');
const { PayrollRegister } = require('../database/postgres.models');
const Employee = require('../models/Employee.model');
const Attendance = require('../models/Attendance.model');
const logger = require('../utils/logger');
const moment = require('moment');

// Indian statutory configuration
const STATUTORY_CONFIG = {
  pf: {
    employeeRate: 0.12,
    employerRate: 0.12,
    employerPFShare: 0.0367,
    employerPensionShare: 0.0833,
    edliRate: 0.005,
    adminChargesRate: 0.005,
    wageLimit: 15000
  },
  esi: {
    employeeRate: 0.0075,
    employerRate: 0.0325,
    wageLimit: 21000
  },
  pt: {
    MH: [
      { from: 0, to: 7500, amount: 0 },
      { from: 7501, to: 10000, amount: 175 },
      { from: 10001, to: Infinity, amount: 200, amountFeb: 300 }
    ],
    KA: [
      { from: 0, to: 15000, amount: 0 },
      { from: 15001, to: Infinity, amount: 200 }
    ],
    TN: [
      { from: 0, to: 21000, amount: 0 },
      { from: 21001, to: 30000, amount: 135 },
      { from: 30001, to: 45000, amount: 315 },
      { from: 45001, to: 60000, amount: 690 },
      { from: 60001, to: Infinity, amount: 1095 }
    ],
    DL: []
  },
  minimumWage: {
    MH: { unskilled: 13558, semiskilled: 14898, skilled: 16168 },
    KA: { unskilled: 12000, semiskilled: 13200, skilled: 14500 },
    DL: { unskilled: 17494, semiskilled: 19279, skilled: 21215 },
    TN: { unskilled: 12000, semiskilled: 12800, skilled: 13800 }
  }
};

class PayrollEngine {

  // ─── STEP 1: LOCK ATTENDANCE ────────────────────────────────────────────────
  async lockAttendance(orgId, month, lockedBy) {
    const startDate = moment(month).startOf('month').toDate();
    const endDate = moment(month).endOf('month').toDate();

    // Only persist lockedBy when it is a valid ObjectId; otherwise omit it so a
    // non-ObjectId actor (e.g. a system/automation run) never aborts the lock.
    const setFields = { isLocked: true, lockedAt: new Date() };
    if (mongoose.isValidObjectId(lockedBy)) setFields.lockedBy = lockedBy;

    const result = await Attendance.updateMany(
      { orgId, date: { $gte: startDate, $lte: endDate }, isLocked: false },
      { $set: setFields }
    );

    logger.info(`Attendance locked: ${result.modifiedCount} records for ${month}`);
    return { lockedRecords: result.modifiedCount, month };
  }

  // ─── STEP 2: FETCH ATTENDANCE SUMMARY PER EMPLOYEE ──────────────────────────
  async getAttendanceSummary(orgId, employeeId, month) {
    const startDate = moment(month).startOf('month').toDate();
    const endDate = moment(month).endOf('month').toDate();
    const workingDays = moment(month).daysInMonth();

    const records = await Attendance.find({
      orgId, employeeId, date: { $gte: startDate, $lte: endDate }
    });

    let presentDays = 0, halfDays = 0, lopDays = 0, otHours = 0, billedDays = 0, nightShifts = 0;

    for (const rec of records) {
      switch (rec.status) {
      case 'present': case 'on_duty': case 'wfh': presentDays++; break;
      case 'half_day': halfDays++; break;
      case 'leave': if (rec.leaveType === 'LOP') lopDays++; else presentDays++; break;
      case 'absent': lopDays++; break;
      case 'public_holiday': case 'weekly_off': presentDays++; break;
      }
      otHours += rec.overtimeHours || 0;
      if (rec.isBilled) billedDays++;
      if (rec.nightShift) nightShifts++;
    }

    const paidDays = presentDays + (halfDays * 0.5);
    return { workingDays, presentDays, halfDays, paidDays, lopDays, otHours, billedDays, nightShifts };
  }

  // Pure (no DB) attendance summariser — used by the batched payroll run.
  // Takes already-fetched attendance records for one employee + the month.
  summariseAttendance(records, month) {
    const workingDays = moment(month).daysInMonth();
    let presentDays = 0, halfDays = 0, lopDays = 0, otHours = 0, billedDays = 0, nightShifts = 0;
    for (const rec of records) {
      switch (rec.status) {
      case 'present': case 'on_duty': case 'wfh': presentDays++; break;
      case 'half_day': halfDays++; break;
      case 'leave': if (rec.leaveType === 'LOP') lopDays++; else presentDays++; break;
      case 'absent': lopDays++; break;
      case 'public_holiday': case 'weekly_off': presentDays++; break;
      }
      otHours += rec.overtimeHours || 0;
      if (rec.isBilled) billedDays++;
      if (rec.nightShift) nightShifts++;
    }
    const paidDays = presentDays + (halfDays * 0.5);
    return { workingDays, presentDays, halfDays, paidDays, lopDays, otHours, billedDays, nightShifts };
  }

  // ─── STEP 3: CALCULATE SALARY COMPONENTS ────────────────────────────────────
  calculateSalary(employee, attendanceSummary) {
    const { paidDays, workingDays, otHours, nightShifts } = attendanceSummary;
    const ratio = paidDays / workingDays;

    const basic = Math.round(employee.basic * ratio);
    const hra = Math.round(basic * 0.4);
    const da = Math.round(basic * 0.25);
    const conveyance = Math.round(1600 * ratio);
    const medical = Math.round(1250 * ratio);
    const nightAllowance = nightShifts * 100;
    const specialAllowanceRaw = Math.round((employee.ctc / 12 - basic - hra - da - conveyance - medical) * ratio);
    const specialAllowance = Math.max(0, specialAllowanceRaw);
    const overtimePay = Math.round(otHours * (basic / workingDays / 8) * 2);

    const grossEarnings = basic + hra + da + conveyance + medical + nightAllowance + specialAllowance + overtimePay;

    return {
      basic, hra, da, conveyance, medical, nightAllowance,
      skillAllowance: 0, projectAllowance: 0,
      specialAllowance,
      overtimePay, variablePay: 0, bonus: 0, grossEarnings
    };
  }

  // ─── STEP 4: CALCULATE STATUTORY DEDUCTIONS ─────────────────────────────────
  calculateStatutory(earnings, employee, state = 'MH') {
    const { grossEarnings, basic } = earnings;
    const cfg = STATUTORY_CONFIG;

    // PF
    let pfEmployee = 0, pfEmployer = 0, edli = 0, pfAdmin = 0;
    if (employee.pfApplicable) {
      const pfWage = Math.min(basic, cfg.pf.wageLimit);
      pfEmployee = Math.round(pfWage * cfg.pf.employeeRate);
      pfEmployer = Math.round(pfWage * cfg.pf.employerRate);
      edli = Math.round(pfWage * cfg.pf.edliRate);
      pfAdmin = Math.round(pfWage * cfg.pf.adminChargesRate);
    }

    // ESI
    let esiEmployee = 0, esiEmployer = 0;
    if (employee.esiApplicable && grossEarnings <= cfg.esi.wageLimit) {
      esiEmployee = Math.round(grossEarnings * cfg.esi.employeeRate);
      esiEmployer = Math.round(grossEarnings * cfg.esi.employerRate);
    }

    // Professional Tax
    let pt = 0;
    if (employee.ptApplicable && cfg.pt[state]) {
      const slabs = cfg.pt[state];
      const isFeb = moment().month() === 1; // 0-indexed, so 1 is Feb

      for (const slab of slabs) {
        if (grossEarnings >= slab.from && grossEarnings <= (slab.to || Infinity)) {
          pt = (isFeb && slab.amountFeb) ? slab.amountFeb : slab.amount;
          break;
        }
      }
    }

    // TDS placeholder (requires annual income projection)
    const tds = 0;

    const totalDeductions = pfEmployee + esiEmployee + pt + tds;

    return {
      pfEmployee, pfEmployer, esiEmployee, esiEmployer, edli, pfAdminCharges: pfAdmin,
      professionalTax: pt, tds, lwf: 0, totalDeductions
    };
  }

  // ─── STEP 5: AI ANOMALY DETECTION ──────────────────────────────────────────
  detectAnomalies(payrollRecord, employee, state = 'MH') {
    const flags = [];
    const cfg = STATUTORY_CONFIG;

    // Minimum wage check
    const minWage = cfg.minimumWage[state];
    if (minWage) {
      const grade = employee.grade?.toLowerCase() || 'unskilled';
      const applicableMin = minWage[grade] || minWage.unskilled;
      if (payrollRecord.grossEarnings < applicableMin) {
        flags.push({
          severity: 'critical',
          type: 'minimum_wage_violation',
          message: `Gross ₹${payrollRecord.grossEarnings} below minimum wage ₹${applicableMin} for ${state}`,
          suggestedAction: 'Increase special allowance to meet minimum wage'
        });
      }
    }

    // Overtime anomaly (>100 hours)
    if (payrollRecord.overtimeHours > 100) {
      flags.push({
        severity: 'warning',
        type: 'excessive_overtime',
        message: `OT ${payrollRecord.overtimeHours} hours exceeds 100-hour threshold`,
        suggestedAction: 'Verify with site supervisor'
      });
    }

    // Zero pay days with active status
    if (payrollRecord.paidDays === 0 && employee.status === 'active') {
      flags.push({
        severity: 'warning',
        type: 'zero_attendance_active',
        message: 'Active employee with 0 paid days',
        suggestedAction: 'Verify attendance data or employee status'
      });
    }

    // Salary spike (>30% change vs expected)
    if (employee.ctc && payrollRecord.grossEarnings > (employee.ctc / 12) * 1.3) {
      flags.push({
        severity: 'info',
        type: 'salary_spike',
        message: `Gross exceeds expected monthly CTC by ${Math.round((payrollRecord.grossEarnings / (employee.ctc / 12) - 1) * 100)}%`,
        suggestedAction: 'Verify variable pay and overtime'
      });
    }

    return flags;
  }

  // ─── STEP 6: GENERATE PAYSLIP ──────────────────────────────────────────────
  generatePayslip(payrollRecord) {
    return {
      header: {
        orgName: payrollRecord.orgName || 'NKAIZEN Services',
        empCode: payrollRecord.empCode,
        empName: payrollRecord.empName,
        designation: payrollRecord.designation,
        department: payrollRecord.sector,
        month: payrollRecord.payrollMonth,
        uan: payrollRecord.uan,
        pan: payrollRecord.pan
      },
      attendance: {
        workingDays: payrollRecord.workingDays,
        presentDays: payrollRecord.presentDays,
        paidDays: payrollRecord.paidDays,
        lopDays: payrollRecord.lopDays,
        overtimeHours: payrollRecord.overtimeHours
      },
      earnings: {
        basic: payrollRecord.basic,
        hra: payrollRecord.hra,
        da: payrollRecord.da,
        conveyance: payrollRecord.conveyance,
        medical: payrollRecord.medical,
        nightAllowance: payrollRecord.nightAllowance,
        specialAllowance: payrollRecord.specialAllowance,
        overtimePay: payrollRecord.overtimePay,
        variablePay: payrollRecord.variablePay,
        grossEarnings: payrollRecord.grossEarnings
      },
      deductions: {
        pfEmployee: payrollRecord.pfEmployee,
        esiEmployee: payrollRecord.esiEmployee,
        professionalTax: payrollRecord.professionalTax,
        tds: payrollRecord.tds,
        advanceRecovery: payrollRecord.advanceRecovery,
        loanEmi: payrollRecord.loanEmi,
        totalDeductions: payrollRecord.totalDeductions
      },
      netPay: payrollRecord.netPay
    };
  }

  // ─── STEP 7: BANK TRANSFER FILE (NEFT FORMAT) ──────────────────────────────
  generateBankFile(payrollRecords, employees) {
    const lines = [];
    const header = `NEFT|${moment().format('DDMMYYYY')}|NKAIZEN_SALARY|${payrollRecords.length}|${payrollRecords.reduce((s, r) => s + parseFloat(r.netPay), 0)}`;
    lines.push(header);

    for (const record of payrollRecords) {
      const emp = employees.find(e => e._id.toString() === record.employeeId);
      if (!emp || !emp.bankDetails) continue;
      lines.push([
        emp.bankDetails.ifscCode,
        emp.bankDetails.accountNumber,
        emp.name,
        record.netPay,
        'SALARY',
        record.empCode,
        record.payrollMonth
      ].join('|'));
    }

    return lines.join('\n');
  }

  // ─── MASTER PROCESS: RUN FULL PAYROLL ──────────────────────────────────────
  async runPayroll(orgId, month, division, processedBy) {
    logger.info(`Starting payroll run: org=${orgId}, month=${month}, division=${division}`);

    // Lock attendance
    await this.lockAttendance(orgId, month, processedBy);

    // Get eligible employees
    const query = { orgId, status: 'active' };
    if (division !== 'Both') query.division = division;
    const employees = await Employee.find(query);

    const results = { processed: 0, flagged: 0, errors: 0, totalGross: 0, totalNet: 0, flags: [] };
    const payrollMonth = moment(month).startOf('month').format('YYYY-MM-DD');

    // ── 1 query for ALL attendance this month (was: 1 query PER employee) ──────
    const startDate = moment(month).startOf('month').toDate();
    const endDate   = moment(month).endOf('month').toDate();
    const empIds    = employees.map(e => e._id);
    const allAttendance = await Attendance.find({
      orgId, employeeId: { $in: empIds }, date: { $gte: startDate, $lte: endDate }
    });

    // Group attendance by employeeId in memory
    const attendanceByEmp = new Map();
    for (const rec of allAttendance) {
      const key = rec.employeeId.toString();
      if (!attendanceByEmp.has(key)) attendanceByEmp.set(key, []);
      attendanceByEmp.get(key).push(rec);
    }

    // ── Compute every record in memory (no DB, no awaits) ─────────────────────
    const records = [];
    for (const emp of employees) {
      try {
        const attendance = this.summariseAttendance(attendanceByEmp.get(emp._id.toString()) || [], month);
        const earnings   = this.calculateSalary(emp, attendance);
        const statutory  = this.calculateStatutory(earnings, emp, 'MH');
        const netPay     = earnings.grossEarnings - statutory.totalDeductions;

        const record = {
          orgId, payrollMonth,
          employeeId: emp._id.toString(),
          // NOT-NULL columns — always provide a value even for incomplete employee records
          empCode: emp.empCode || `EMP-${emp._id.toString().slice(-6)}`,
          empName: emp.name || 'Unknown',
          division: emp.division || 'NonIT',
          sector: emp.sector || 'General',
          siteId: emp.siteId?.toString(),
          grade: emp.grade, designation: emp.designation,
          ...attendance, ...earnings, ...statutory,
          // Map engine field name → PostgreSQL column name
          overtimeHours: attendance.otHours,
          netPay, ctc: emp.ctc, uan: emp.uan,
          esicNumber: emp.esicNumber, pan: emp.pan,
          status: 'draft'
        };
        delete record.otHours; // not a column — replaced by overtimeHours above

        const flags = this.detectAnomalies(record, emp);
        if (flags.length > 0) {
          record.aiFlags = flags;
          record.status = 'ai_review';
          results.flagged++;
          results.flags.push({ empCode: emp.empCode, empName: emp.name, flags });
        }

        records.push(record);
        results.totalGross += earnings.grossEarnings;
        results.totalNet += netPay;
      } catch (err) {
        logger.error(`Payroll compute error for ${emp.empCode}:`, err);
        results.errors++;
      }
    }

    // ── 1 batched write (was: 1 remote PostgreSQL upsert PER employee) ────────
    if (records.length) {
      try {
        // Clear any existing draft run for this org+month so re-runs stay idempotent
        await PayrollRegister.destroy({ where: { orgId, payrollMonth } });
        // Insert in chunks to stay within request-size limits
        const CHUNK = 500;
        for (let i = 0; i < records.length; i += CHUNK) {
          await PayrollRegister.bulkCreate(records.slice(i, i + CHUNK));
        }
        results.processed = records.length;
      } catch (err) {
        logger.error('Payroll bulk write error:', err);
        results.errors += records.length;
      }
    }

    logger.info(`Payroll complete: ${results.processed} processed, ${results.flagged} flagged, ${results.errors} errors`);
    return results;
  }

  // ─── GET PAYROLL SUMMARY ────────────────────────────────────────────────────
  async getPayrollSummary(orgId, month) {
    const records = await PayrollRegister.findAll({
      where: { orgId, payrollMonth: moment(month).startOf('month').format('YYYY-MM-DD') }
    });

    const summary = { total: records.length, byDivision: {}, byStatus: {}, totals: {} };
    let totalGross = 0, totalNet = 0, totalPF = 0, totalESI = 0;

    for (const r of records) {
      summary.byDivision[r.division] = (summary.byDivision[r.division] || 0) + 1;
      summary.byStatus[r.status] = (summary.byStatus[r.status] || 0) + 1;
      totalGross += parseFloat(r.grossEarnings);
      totalNet += parseFloat(r.netPay);
      totalPF += parseFloat(r.pfEmployee) + parseFloat(r.pfEmployer);
      totalESI += parseFloat(r.esiEmployee) + parseFloat(r.esiEmployer);
    }

    summary.totals = { grossEarnings: totalGross, netPay: totalNet, pfTotal: totalPF, esiTotal: totalESI };
    return summary;
  }
}

module.exports = new PayrollEngine();
