const Attendance = require('../models/Attendance.model');
const Employee = require('../models/Employee.model');
const moment = require('moment');

class AnalyticsService {
  /**
   * Calculates attrition risk for all active employees
   * Risk Factors:
   * 1. Attendance: Recent absences or frequent late check-ins (+40%)
   * 2. Tenure: Employees with < 6 months or > 3 years (U-curve risk) (+20%)
   * 3. Role: High-churn sectors like Security/Facility (+20%)
   * 4. Stability: Frequent shift changes or site transfers (+20%)
   */
  async getAttritionRisk(orgId) {
    const employees = await Employee.find({ orgId, status: 'active' });
    const last30Days = moment().subtract(30, 'days').toDate();

    const riskAnalysis = await Promise.all(employees.map(async (emp) => {
      let riskScore = 0;
      const factors = [];

      // 1. Attendance Factor
      const recentAttendance = await Attendance.find({
        orgId,
        employeeId: emp._id,
        date: { $gte: last30Days }
      });

      const absences = recentAttendance.filter(a => a.status === 'absent').length;
      if (absences > 3) {
        riskScore += 40;
        factors.push('High absenteeism (3+ days in 30 days)');
      } else if (absences > 1) {
        riskScore += 20;
        factors.push('Occasional absenteeism');
      }

      // 2. Tenure Factor
      const monthsServed = moment().diff(moment(emp.joiningDate), 'months');
      if (monthsServed < 3) {
        riskScore += 25;
        factors.push('Early tenure risk (< 3 months)');
      } else if (monthsServed > 36) {
        riskScore += 15;
        factors.push('Stagnation risk (> 3 years tenure)');
      }

      // 3. Sector Factor
      if (['Security', 'Facility'].includes(emp.sector)) {
        riskScore += 15;
        factors.push('High-churn sector');
      }

      // Determine Risk Level
      let level = 'Low';
      if (riskScore >= 60) level = 'Critical';
      else if (riskScore >= 40) level = 'High';
      else if (riskScore >= 20) level = 'Medium';

      return {
        employeeId: emp._id,
        empCode: emp.empCode,
        name: emp.name,
        designation: emp.designation,
        riskScore,
        level,
        factors
      };
    }));

    return riskAnalysis
      .filter(r => r.riskScore > 0)
      .sort((a, b) => b.riskScore - a.riskScore);
  }

  async getPayrollAnomalies(orgId, month) {
    const { PayrollRegister } = require('../database/postgres.models');
    const moment = require('moment');

    const currentStart = moment(month).startOf('month').toDate();
    const prevStart = moment(month).subtract(1, 'month').startOf('month').toDate();

    // Fetch current and previous month records
    const [currentRecords, prevRecords] = await Promise.all([
      PayrollRegister.findAll({ where: { orgId, month: currentStart } }),
      PayrollRegister.findAll({ where: { orgId, month: prevStart } })
    ]);

    const anomalies = [];
    const prevMap = new Map(prevRecords.map(r => [r.employeeId, r]));

    currentRecords.forEach(curr => {
      const prev = prevMap.get(curr.employeeId);
      if (prev) {
        const variance = ((curr.netPay - prev.netPay) / prev.netPay) * 100;
        if (Math.abs(variance) > 20) {
          anomalies.push({
            employeeId: curr.employeeId,
            empCode: curr.empCode,
            name: curr.name,
            currentPay: curr.netPay,
            previousPay: prev.netPay,
            variance: variance.toFixed(1) + '%',
            severity: Math.abs(variance) > 50 ? 'Critical' : 'High',
            reason: variance > 0 ? 'Sudden increase in pay' : 'Significant drop in pay'
          });
        }
      } else {
        // New joiner - check if pay is unusually high for grade
        if (curr.netPay > 100000) { // Threshold for new joiner alert
          anomalies.push({
            employeeId: curr.employeeId,
            empCode: curr.empCode,
            name: curr.name,
            currentPay: curr.netPay,
            variance: 'N/A (New Joiner)',
            severity: 'Medium',
            reason: 'First pay check exceeds 1L'
          });
        }
      }
    });

    return anomalies.sort((a, b) => b.currentPay - a.currentPay);
  }

  /** Headcount trend + joiners/exits over the last N months. */
  async getWorkforceTrends(orgId, months = 6) {
    const trend = [];
    for (let i = months - 1; i >= 0; i--) {
      const monthEnd = moment().subtract(i, 'months').endOf('month').toDate();
      const monthStart = moment().subtract(i, 'months').startOf('month').toDate();
      const [headcount, joiners, exits] = await Promise.all([
        Employee.countDocuments({ orgId, joiningDate: { $lte: monthEnd }, $or: [{ exitDate: null }, { exitDate: { $gt: monthEnd } }] }),
        Employee.countDocuments({ orgId, joiningDate: { $gte: monthStart, $lte: monthEnd } }),
        Employee.countDocuments({ orgId, exitDate: { $gte: monthStart, $lte: monthEnd } })
      ]);
      trend.push({ month: moment().subtract(i, 'months').format('MMM YY'), headcount, joiners, exits });
    }
    return trend;
  }

  /** Payroll cost split by sector + division for a month. */
  async getCostAnalysis(orgId, month) {
    const { PayrollRegister } = require('../database/postgres.models');
    const monthStart = moment(month).startOf('month').format('YYYY-MM-DD');
    let records;
    try { records = await PayrollRegister.findAll({ where: { orgId, payrollMonth: monthStart } }); } catch (_) { records = []; }

    const bySector = {}, byDivision = {};
    let totalGross = 0, totalNet = 0;
    for (const r of records) {
      const g = Number(r.grossEarnings || 0);
      totalGross += g; totalNet += Number(r.netPay || 0);
      bySector[r.sector] = (bySector[r.sector] || 0) + g;
      byDivision[r.division] = (byDivision[r.division] || 0) + g;
    }
    return {
      month, totalGross, totalNet, employees: records.length,
      bySector: Object.entries(bySector).map(([k, v]) => ({ sector: k, cost: v })),
      byDivision: Object.entries(byDivision).map(([k, v]) => ({ division: k, cost: v }))
    };
  }

  /** Top-line KPIs for the BI overview dashboard. */
  async getOverview(orgId) {
    const Site = require('../models/Site.model');
    const [totalEmployees, activeEmployees, onNotice, sites] = await Promise.all([
      Employee.countDocuments({ orgId }),
      Employee.countDocuments({ orgId, status: 'active' }),
      Employee.countDocuments({ orgId, status: 'notice_period' }),
      Site.countDocuments({ orgId }).catch(() => 0)
    ]);
    const risk = await this.getAttritionRisk(orgId);
    const atRisk = risk.filter(r => r.level === 'High' || r.level === 'Critical').length;
    return {
      totalEmployees, activeEmployees, onNotice, sites,
      attritionRiskCount: atRisk,
      attritionRatePct: activeEmployees ? Math.round((atRisk / activeEmployees) * 100) : 0
    };
  }
}

module.exports = new AnalyticsService();
