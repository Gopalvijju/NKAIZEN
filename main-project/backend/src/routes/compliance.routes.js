const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const { ComplianceFiling } = require('../database/postgres.models');
const Op = { 
  in: Symbol.for('in'), 
  notIn: Symbol.for('notIn'), 
  lt: Symbol.for('lt'), 
  gte: Symbol.for('gte'), 
  between: Symbol.for('between') 
};
const moment = require('moment');

const complianceService = require('../services/complianceService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/compliance/registers/muster-roll
router.get('/registers/muster-roll', async (req, res, next) => {
  try {
    const { siteId, month } = req.query;
    if (!siteId || !month) return res.status(400).json({ error: 'SiteId and Month required' });

    const workbook = await complianceService.generateMusterRoll(req.orgId, siteId, month);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=MusterRoll_${siteId}_${month}.xlsx`);
    
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/registers/wage-register
router.get('/registers/wage-register', async (req, res, next) => {
  try {
    const { siteId, month } = req.query;
    if (!siteId || !month) return res.status(400).json({ error: 'SiteId and Month required' });

    const workbook = await complianceService.generateWageRegister(req.orgId, siteId, month);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=WageRegister_${siteId}_${month}.xlsx`);
    
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/calendar
router.get('/calendar', async (req, res, next) => {
  try {
    const { month, status } = req.query;
    const where = { orgId: req.orgId };
    if (month) {
      where.dueDate = { [Op.between]: [moment(month).startOf('month').toDate(), moment(month).endOf('month').toDate()] };
    }
    if (status) where.status = status;

    const filings = await ComplianceFiling.findAll({ where, order: [['dueDate', 'ASC']] });
    res.json({ filings });
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/alerts
router.get('/alerts', async (req, res, next) => {
  try {
    const today = new Date();
    const in14Days = moment().add(14, 'days').toDate();

    const [overdue, dueSoon] = await Promise.all([
      ComplianceFiling.findAll({ where: { orgId: req.orgId, dueDate: { [Op.lt]: today }, status: { [Op.notIn]: ['filed', 'paid'] } } }),
      ComplianceFiling.findAll({ where: { orgId: req.orgId, dueDate: { [Op.between]: [today, in14Days] }, status: { [Op.notIn]: ['filed', 'paid'] } } })
    ]);

    res.json({ overdue, dueSoon, overdueCount: overdue.length, dueSoonCount: dueSoon.length });
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/expiring-docs
router.get('/expiring-docs', async (req, res, next) => {
  try {
    const { days } = req.query;
    const alerts = await complianceService.getExpiringDocuments(req.orgId, days ? parseInt(days) : 30);
    res.json(alerts);
  } catch (err) { next(err); }
});

// POST /api/v1/compliance/filings
router.post('/filings', async (req, res, next) => {
  try {
    const filing = await ComplianceFiling.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ filing });
  } catch (err) { next(err); }
});

// PUT /api/v1/compliance/filings/:id/filed
router.put('/filings/:id/filed', async (req, res, next) => {
  try {
    const filing = await ComplianceFiling.findOne({ where: { id: req.params.id, orgId: req.orgId } });
    if (!filing) return res.status(404).json({ error: 'Filing not found' });

    filing.status = 'filed';
    filing.filedDate = req.body.filedDate || new Date();
    filing.challanNumber = req.body.challanNumber;
    filing.filedBy = req.user._id.toString();
    await filing.save();

    res.json({ filing });
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/dashboard
router.get('/dashboard', async (req, res) => {
  // Graceful degradation: if Postgres/Supabase is unreachable, return zeroed
  // counters instead of a 500. Each count is awaited independently so one
  // table failure doesn't poison the whole dashboard.
  const safeCount = (where) =>
    ComplianceFiling.count({ where }).catch((err) => {
      require('../utils/logger').warn(`compliance/dashboard count failed: ${err.message}`);
      return 0;
    });

  const [overdue, dueSoon7, dueMonth, filed] = await Promise.all([
    safeCount({ orgId: req.orgId, dueDate: { [Op.lt]: new Date() }, status: { [Op.notIn]: ['filed', 'paid'] } }),
    safeCount({ orgId: req.orgId, dueDate: { [Op.between]: [new Date(), moment().add(7, 'days').toDate()] }, status: { [Op.notIn]: ['filed', 'paid'] } }),
    safeCount({ orgId: req.orgId, dueDate: { [Op.between]: [new Date(), moment().add(30, 'days').toDate()] }, status: { [Op.notIn]: ['filed', 'paid'] } }),
    safeCount({ orgId: req.orgId, filedDate: { [Op.gte]: moment().startOf('month').toDate() }, status: { [Op.in]: ['filed', 'paid'] } })
  ]);

  res.json({ overdue, dueSoon7, dueMonth, filedThisMonth: filed });
});

// GET /api/v1/compliance/portal/dashboard
router.get('/portal/dashboard', async (req, res, next) => {
  try {
    // Basic role check
    const isClient = req.user.role === 'client_external' || req.user.role === 'software_client';
    const isStaff = ['admin', 'super_admin', 'master', 'hr_mgr'].includes(req.user.role);

    if (!isClient && !isStaff) {
      return res.status(403).json({ error: 'Access denied to Client Portal' });
    }

    const [recentFilings, siteData] = await Promise.all([
      ComplianceFiling.findAll({ 
        where: { orgId: req.orgId, status: 'filed' },
        limit: 5,
        order: [['filedDate', 'DESC']]
      }),
      // In a real scenario, we would aggregate attendance for req.user.siteIds
      // For now, providing a structured response for the portal
      Promise.resolve({
        attendanceTrend: [94, 96, 95, 98, 97, 96, 99],
        totalStaff: 240,
        compliantSites: req.user.siteIds?.length || 1
      })
    ]);

    res.json({ 
      recentFilings, 
      siteData,
      orgIdentity: { name: 'NKAIZEN Services', status: 'verified' }
    });
  } catch (err) { next(err); }
});

// ── Statutory due-date rules (Indian Non-IT compliance) ──────────────────────
// Each item: dayOfNextMonth = the day in the FOLLOWING month it is due (PF/ESI
// for a payroll month are paid the next month). LWF is half-yearly (MH).
const STATUTORY_RULES = [
  { item: 'PF ECR (Electronic Challan-cum-Return)', category: 'PF',  statute: 'EPF Act 1952',   dueDay: 15 },
  { item: 'ESI Contribution',                       category: 'ESI', statute: 'ESI Act 1948',    dueDay: 15 },
  { item: 'Professional Tax (PT)',                  category: 'PT',  statute: 'State PT Act',    dueDay: 20 },
  { item: 'TDS Deposit (Salaries)',                 category: 'TDS', statute: 'Income Tax Act',  dueDay: 7  }
];

// GET /api/v1/compliance/calendar/auto?month=YYYY-MM — auto-generated due dates
router.get('/calendar/auto', async (req, res, next) => {
  try {
    const month = req.query.month || moment().format('YYYY-MM');
    const base = moment(`${month}-01`);
    const today = moment();

    const items = STATUTORY_RULES.map(r => {
      // Due in the month AFTER the payroll month
      const due = base.clone().add(1, 'month').date(r.dueDay);
      const status = due.isBefore(today, 'day') ? 'overdue'
        : due.diff(today, 'days') <= 7 ? 'due_soon' : 'upcoming';
      return { item: r.item, category: r.category, statute: r.statute, dueDate: due.format('YYYY-MM-DD'), status, period: month };
    });

    // LWF (Maharashtra) — half-yearly: 30 Jun & 31 Dec
    const m = base.month(); // 0-11
    if (m === 5 || m === 11) {
      const lwfDue = base.clone().endOf('month');
      items.push({ item: 'Labour Welfare Fund (LWF)', category: 'LWF', statute: 'MH LWF Act',
        dueDate: lwfDue.format('YYYY-MM-DD'),
        status: lwfDue.isBefore(today, 'day') ? 'overdue' : 'upcoming', period: month });
    }

    res.json({ month, items });
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/challan/:type?month= — printable statutory challan (HTML)
router.get('/challan/:type', async (req, res, next) => {
  try {
    const type = String(req.params.type || '').toLowerCase();
    const titles = {
      'pf-ecr': 'PF — Electronic Challan-cum-Return (ECR)',
      'esi':    'ESI Contribution Challan',
      'pt':     'Professional Tax Challan',
      'tds':    'TDS Deposit Challan (Form 281 — Salaries)'
    };
    if (!titles[type]) return res.status(400).json({ error: 'Unknown challan type. Use: pf-ecr, esi, pt, tds' });

    const month = req.query.month || moment().format('YYYY-MM');
    const challanNo = `${type.toUpperCase()}-${month.replace('-', '')}-${Math.floor(Math.random() * 9000) + 1000}`;

    // Pull amounts from payroll statutory summary if available; else show blank template
    let amounts = { employee: 0, employer: 0, total: 0 };
    try {
      const payrollEngine = require('../services/payrollEngine');
      if (payrollEngine.getPayrollSummary) {
        const summary = await payrollEngine.getPayrollSummary(req.orgId, month);
        const t = summary?.totals || {};
        if (type === 'pf-ecr') amounts = { employee: t.pfEmployee || 0, employer: t.pfEmployer || 0, total: t.pfTotal || ((t.pfEmployee || 0) + (t.pfEmployer || 0)) };
        else if (type === 'esi') amounts = { employee: t.esiEmployee || 0, employer: t.esiEmployer || 0, total: (t.esiEmployee || 0) + (t.esiEmployer || 0) };
        else if (type === 'tds') amounts = { employee: t.tdsTotal || t.tds || 0, employer: 0, total: t.tdsTotal || t.tds || 0 };
        else if (type === 'pt') amounts = { employee: t.ptTotal || t.pt || 0, employer: 0, total: t.ptTotal || t.pt || 0 };
      }
    } catch (_) { /* no payroll data — render a blank challan */ }

    const money = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${titles[type]}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;max-width:720px;margin:24px auto;padding:0 24px;}
  .hdr{text-align:center;border-bottom:3px solid #1e5fa8;padding-bottom:12px;margin-bottom:20px;}
  .brand{font-size:22px;font-weight:800;color:#1e5fa8;} h1{font-size:18px;margin:6px 0;}
  table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;}
  th{background:#f1f5f9;text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;}
  td{padding:10px;border-bottom:1px solid #f1f5f9;} .r{text-align:right;}
  .grand{font-weight:800;border-top:2px solid #1e5fa8;} .muted{color:#64748b;font-size:12px;}
  @media print{.noprint{display:none;}}
</style></head><body>
  <div class="hdr"><div class="brand">NKAIZEN Services</div><h1>${titles[type]}</h1>
    <div class="muted">Challan No: ${challanNo} &nbsp;|&nbsp; Contribution Period: ${month}</div></div>
  <table>
    <tr><th>Particulars</th><th class="r">Amount</th></tr>
    <tr><td>Employee Contribution</td><td class="r">${money(amounts.employee)}</td></tr>
    <tr><td>Employer Contribution</td><td class="r">${money(amounts.employer)}</td></tr>
    <tr class="grand"><td>Total Payable</td><td class="r">${money(amounts.total)}</td></tr>
  </table>
  <p class="muted">Establishment: NKAIZEN Services &nbsp;|&nbsp; Generated: ${new Date().toLocaleString('en-IN')}</p>
  <p class="muted" style="text-align:center;margin-top:24px">Computer-generated challan. <span class="noprint">Use Print → Save as PDF, then deposit via the statutory portal.</span></p>
</body></html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) { next(err); }
});

// GET /api/v1/compliance/filings/status?year=YYYY — filings with overdue derivation
router.get('/filings/status', async (req, res, next) => {
  try {
    const year = req.query.year || String(new Date().getFullYear());
    const start = new Date(`${year}-01-01`);
    const end = new Date(`${Number(year) + 1}-01-01`);
    const filings = await ComplianceFiling.findAll({
      where: { orgId: req.orgId, dueDate: { [Op.between]: [start, end] } },
      order: [['dueDate', 'ASC']]
    });
    const today = new Date();
    const rows = (filings || []).map(f => {
      const j = f.toJSON ? f.toJSON() : f;
      const filed = j.status === 'filed' || !!j.filedDate;
      const overdue = !filed && j.dueDate && new Date(j.dueDate) < today;
      return { ...j, derivedStatus: filed ? 'filed' : overdue ? 'overdue' : 'pending' };
    });
    const summary = {
      total: rows.length,
      filed: rows.filter(r => r.derivedStatus === 'filed').length,
      overdue: rows.filter(r => r.derivedStatus === 'overdue').length,
      pending: rows.filter(r => r.derivedStatus === 'pending').length
    };
    res.json({ year, summary, filings: rows });
  } catch (err) { next(err); }
});

module.exports = router;
