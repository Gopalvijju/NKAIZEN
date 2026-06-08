const Site = require('../models/Site.model');
const Attendance = require('../models/Attendance.model');
const moment = require('moment');

class BillingService {
  async calculateSlaDeductions(orgId, siteId, month) {
    const startDate = moment(month).startOf('month').toDate();
    const endDate = moment(month).endOf('month').toDate();

    const [site, attendance] = await Promise.all([
      Site.findById(siteId),
      Attendance.find({ orgId, siteId, date: { $gte: startDate, $lte: endDate } })
    ]);

    if (!site) return { deduction: 0, reason: 'Site not found' };

    const sanctionedStrength = site.sanctionedStrength || 0;
    const workingDays = moment(month).daysInMonth();
    const totalManDaysSanctioned = sanctionedStrength * workingDays;
    
    const actualPresentDays = attendance.filter(a => a.status === 'present').length;
    const absenteeismRate = (totalManDaysSanctioned - actualPresentDays) / totalManDaysSanctioned;

    // Enterprise Logic: If absenteeism exceeds 5%, apply deduction
    let slaDeductionPercent = 0;
    if (absenteeismRate > 0.05) {
      slaDeductionPercent = (absenteeismRate - 0.05) * 100;
    }

    return {
      totalManDaysSanctioned,
      actualPresentDays,
      absenteeismRate: (absenteeismRate * 100).toFixed(2) + '%',
      slaDeductionPercent: slaDeductionPercent.toFixed(2) + '%',
      status: slaDeductionPercent > 0 ? 'penalty_applied' : 'compliance_met'
    };
  }
}

module.exports = new BillingService();
