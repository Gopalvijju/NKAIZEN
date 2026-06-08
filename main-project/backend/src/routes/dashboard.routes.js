const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Employee = require('../models/Employee.model');
const Lead = require('../models/Lead.model');
const Contract = require('../models/Contract.model');
const Site = require('../models/Site.model');
const Attendance = require('../models/Attendance.model');
const { Invoice, ComplianceFiling } = require('../database/postgres.models');
const Op = { 
  in: Symbol.for('in'), 
  notIn: Symbol.for('notIn'), 
  lt: Symbol.for('lt'), 
  gte: Symbol.for('gte') 
};
const moment = require('moment');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/dashboard/executive
router.get('/executive', async (req, res) => {
  // Graceful degradation — never let one slow/broken backing service take
  // down the whole executive dashboard. Each underlying query falls back to
  // a sensible default (0 or []) on error.
  const logger = require('../utils/logger');
  const safe = (p, fallback) =>
    Promise.resolve().then(() => p).catch((err) => {
      logger.warn(`dashboard/executive sub-query failed: ${err.message}`);
      return fallback;
    });

  const today = moment().startOf('day').toDate();
  const monthStart = moment().startOf('month').toDate();

  const [
    totalEmployees,
    itEmployees,
    securityEmployees,
    facilityEmployees,
    transportEmployees,
    activeSites,
    todayPresent,
    todayAbsent,
    activeLeads,
    mtdWonDeals,
    mtdInvoiced,
    totalOutstanding,
    overdueFilings,
    expiringContracts
  ] = await Promise.all([
    safe(Employee.countDocuments({ orgId: req.orgId, status: 'active' }), 0),
    safe(Employee.countDocuments({ orgId: req.orgId, status: 'active', division: 'IT' }), 0),
    safe(Employee.countDocuments({ orgId: req.orgId, status: 'active', sector: 'Security' }), 0),
    safe(Employee.countDocuments({ orgId: req.orgId, status: 'active', sector: 'Facility' }), 0),
    safe(Employee.countDocuments({ orgId: req.orgId, status: 'active', sector: 'Transport' }), 0),
    safe(Site.countDocuments({ orgId: req.orgId, status: 'active' }), 0),
    safe(Attendance.countDocuments({ orgId: req.orgId, date: today, status: { $in: ['present', 'on_duty', 'wfh'] } }), 0),
    safe(Attendance.countDocuments({ orgId: req.orgId, date: today, status: 'absent' }), 0),
    safe(Lead.countDocuments({ orgId: req.orgId, status: 'active' }), 0),
    safe(Lead.find({ orgId: req.orgId, status: 'won', updatedAt: { $gte: monthStart } }).select('estimatedValue'), []),
    safe(Invoice.sum('totalAmount', { where: { orgId: req.orgId, invoiceDate: { [Op.gte]: monthStart.toISOString().split('T')[0] } } }), 0),
    safe(Invoice.sum('outstanding', { where: { orgId: req.orgId, status: { [Op.in]: ['sent', 'partially_paid', 'overdue'] } } }), 0),
    safe(ComplianceFiling.count({ where: { orgId: req.orgId, dueDate: { [Op.lt]: today }, status: { [Op.notIn]: ['filed', 'paid'] } } }), 0),
    safe(Contract.countDocuments({ orgId: req.orgId, status: 'active', endDate: { $lte: moment().add(60, 'days').toDate(), $gte: today } }), 0)
  ]);

  const attendanceRate = totalEmployees > 0 ? Math.round(((todayPresent) / totalEmployees) * 100 * 10) / 10 : 0;
  const mtdWonValue = mtdWonDeals.reduce((s, d) => s + (d.estimatedValue || 0), 0);

  res.json({
    workforce: {
      total: totalEmployees,
      byDivision: { IT: itEmployees, Security: securityEmployees, Facility: facilityEmployees, Transport: transportEmployees }
    },
    attendance: { present: todayPresent, absent: todayAbsent, rate: attendanceRate },
    sites: { active: activeSites },
    pipeline: { activeDeals: activeLeads, mtdWonValue, mtdWonCount: mtdWonDeals.length },
    finance: { mtdInvoiced: mtdInvoiced || 0, outstanding: totalOutstanding || 0 },
    alerts: { overdueFilings, expiringContracts }
  });
});

module.exports = router;
