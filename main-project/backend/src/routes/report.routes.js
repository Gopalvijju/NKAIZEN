const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Employee = require('../models/Employee.model');
const Project  = require('../models/Project.model');
let Lead, Attendance;
try { Lead = require('../models/Lead.model'); } catch (_) { Lead = null; }
try { Attendance = require('../models/Attendance.model'); } catch (_) { Attendance = null; }

router.use(authenticate);
router.use(orgIsolation);

// Build a CSV string from an array of objects (no external deps).
function toCsv(rows, columns) {
  const esc = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const header = columns.map(c => esc(c.label)).join(',');
  const body = rows.map(r => columns.map(c => esc(r[c.key])).join(',')).join('\n');
  return `${header}\n${body}`;
}

function sendCsv(res, filename, csv) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

// GET /api/v1/reports/employee
router.get('/employee', authorize('super_admin', 'master', 'admin'), async (req, res, next) => {
  try {
    const [total, active, inactive, divisionBreakdown, sectorBreakdown] = await Promise.all([
      Employee.countDocuments({ orgId: req.orgId }),
      Employee.countDocuments({ orgId: req.orgId, status: 'active' }),
      Employee.countDocuments({ orgId: req.orgId, status: { $ne: 'active' } }),
      Employee.aggregate([
        { $match: { orgId: req.orgId } },
        { $group: { _id: '$division', count: { $sum: 1 } } }
      ]),
      Employee.aggregate([
        { $match: { orgId: req.orgId } },
        { $group: { _id: '$sector', count: { $sum: 1 } } }
      ])
    ]);
    res.json({ report: { total, active, inactive, divisionBreakdown, sectorBreakdown } });
  } catch (err) { next(err); }
});

// GET /api/v1/reports/project
router.get('/project', authorize('super_admin', 'master', 'admin'), async (req, res, next) => {
  try {
    const projects = await Project.find({ orgId: req.orgId })
      .select('name status clientName startDate endDate')
      .lean();
    const statusBreakdown = projects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {});
    res.json({ report: { total: projects.length, statusBreakdown, projects } });
  } catch (err) { next(err); }
});

// GET /api/v1/reports/sales
router.get('/sales', authorize('super_admin', 'master', 'admin'), async (req, res, next) => {
  try {
    if (!Lead) {
      return res.json({ report: { total: 0, totalValue: 0, stageBreakdown: {}, leads: [] } });
    }
    const leads = await Lead.find({ orgId: req.orgId })
      .select('companyName stage estimatedValue probability createdAt status')
      .lean();
    const stageBreakdown = leads.reduce((acc, l) => {
      acc[l.stage] = (acc[l.stage] || 0) + 1;
      return acc;
    }, {});
    const totalValue = leads.reduce((s, l) => s + (l.estimatedValue || 0), 0);
    res.json({ report: { total: leads.length, totalValue, stageBreakdown, leads } });
  } catch (err) { next(err); }
});

// GET /api/v1/reports/attendance-summary?month=YYYY-MM — per-employee attendance
router.get('/attendance-summary', authorize('super_admin', 'master', 'admin', 'hr_mgr'), async (req, res, next) => {
  try {
    if (!Attendance) return res.json({ report: { month: req.query.month, rows: [] } });
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00Z`);
    const end = new Date(start); end.setMonth(end.getMonth() + 1);

    const employees = await Employee.find({ orgId: req.orgId }).select('empCode name division sector').lean();
    const records = await Attendance.find({ orgId: req.orgId, date: { $gte: start, $lt: end } }).lean();

    const byEmp = new Map();
    for (const r of records) {
      const k = r.employeeId?.toString();
      if (!k) continue;
      if (!byEmp.has(k)) byEmp.set(k, { present: 0, absent: 0, leave: 0, ot: 0 });
      const s = byEmp.get(k);
      if (['present', 'on_duty', 'wfh'].includes(r.status)) s.present++;
      else if (r.status === 'absent') s.absent++;
      else if (r.status === 'leave') s.leave++;
      s.ot += r.overtimeHours || 0;
    }

    const rows = employees.map(e => {
      const s = byEmp.get(e._id.toString()) || { present: 0, absent: 0, leave: 0, ot: 0 };
      return { empCode: e.empCode, name: e.name, division: e.division, sector: e.sector,
        present: s.present, absent: s.absent, leave: s.leave, overtimeHours: s.ot };
    });
    res.json({ report: { month, total: rows.length, rows } });
  } catch (err) { next(err); }
});

// GET /api/v1/reports/headcount — active headcount by sector/division/site
router.get('/headcount', authorize('super_admin', 'master', 'admin', 'hr_mgr'), async (req, res, next) => {
  try {
    const [byDivision, bySector, bySite, total] = await Promise.all([
      Employee.aggregate([{ $match: { orgId: req.orgId, status: 'active' } }, { $group: { _id: '$division', count: { $sum: 1 } } }]),
      Employee.aggregate([{ $match: { orgId: req.orgId, status: 'active' } }, { $group: { _id: '$sector', count: { $sum: 1 } } }]),
      Employee.aggregate([{ $match: { orgId: req.orgId, status: 'active' } }, { $group: { _id: '$siteId', count: { $sum: 1 } } }]),
      Employee.countDocuments({ orgId: req.orgId, status: 'active' })
    ]);
    res.json({ report: { total, byDivision, bySector, bySite } });
  } catch (err) { next(err); }
});

// GET /api/v1/reports/:type/export?format=csv&month= — CSV download
router.get('/:type/export', authorize('super_admin', 'master', 'admin', 'hr_mgr'), async (req, res, next) => {
  try {
    const { type } = req.params;
    const month = req.query.month || new Date().toISOString().slice(0, 7);

    if (type === 'employee') {
      const emps = await Employee.find({ orgId: req.orgId }).select('empCode name division sector designation status').lean();
      const csv = toCsv(emps, [
        { key: 'empCode', label: 'Emp Code' }, { key: 'name', label: 'Name' },
        { key: 'division', label: 'Division' }, { key: 'sector', label: 'Sector' },
        { key: 'designation', label: 'Designation' }, { key: 'status', label: 'Status' }
      ]);
      return sendCsv(res, `employee-report-${month}.csv`, csv);
    }

    if (type === 'project') {
      const projects = await Project.find({ orgId: req.orgId }).select('code name clientName status startDate endDate').lean();
      const csv = toCsv(projects, [
        { key: 'code', label: 'Code' }, { key: 'name', label: 'Project' }, { key: 'clientName', label: 'Client' },
        { key: 'status', label: 'Status' }, { key: 'startDate', label: 'Start' }, { key: 'endDate', label: 'End' }
      ]);
      return sendCsv(res, `project-report-${month}.csv`, csv);
    }

    if (type === 'sales') {
      const leads = Lead ? await Lead.find({ orgId: req.orgId }).select('companyName stage estimatedValue status').lean() : [];
      const csv = toCsv(leads, [
        { key: 'companyName', label: 'Company' }, { key: 'stage', label: 'Stage' },
        { key: 'estimatedValue', label: 'Est. Value' }, { key: 'status', label: 'Status' }
      ]);
      return sendCsv(res, `sales-report-${month}.csv`, csv);
    }

    if (type === 'attendance') {
      const start = new Date(`${month}-01T00:00:00Z`);
      const end = new Date(start); end.setMonth(end.getMonth() + 1);
      const employees = await Employee.find({ orgId: req.orgId }).select('empCode name').lean();
      const records = Attendance ? await Attendance.find({ orgId: req.orgId, date: { $gte: start, $lt: end } }).lean() : [];
      const byEmp = new Map();
      for (const r of records) {
        const k = r.employeeId?.toString(); if (!k) continue;
        if (!byEmp.has(k)) byEmp.set(k, { present: 0, absent: 0 });
        const s = byEmp.get(k);
        if (['present', 'on_duty', 'wfh'].includes(r.status)) s.present++;
        else if (r.status === 'absent') s.absent++;
      }
      const rows = employees.map(e => {
        const s = byEmp.get(e._id.toString()) || { present: 0, absent: 0 };
        return { empCode: e.empCode, name: e.name, present: s.present, absent: s.absent };
      });
      const csv = toCsv(rows, [
        { key: 'empCode', label: 'Emp Code' }, { key: 'name', label: 'Name' },
        { key: 'present', label: 'Present Days' }, { key: 'absent', label: 'Absent Days' }
      ]);
      return sendCsv(res, `attendance-report-${month}.csv`, csv);
    }

    return res.status(400).json({ error: 'Unknown report type. Use: employee, project, sales, attendance' });
  } catch (err) { next(err); }
});

// Existing statutory report stubs
router.get('/salary-register', async (_req, res) => res.json({ message: 'Salary register report endpoint' }));
router.get('/pf-ecr',          async (_req, res) => res.json({ message: 'PF ECR report endpoint' }));
router.get('/esi-challan',     async (_req, res) => res.json({ message: 'ESI challan report endpoint' }));

module.exports = router;
