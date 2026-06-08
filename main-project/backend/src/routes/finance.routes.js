const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const { Invoice } = require('../database/postgres.models');
const Op = { in: Symbol.for('in'), eq: Symbol.for('eq') };
const moment = require('moment');

const billingService = require('../services/billingService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/finance/sla-reconciliation
router.get('/sla-reconciliation', async (req, res, next) => {
  try {
    const { siteId, month } = req.query;
    if (!siteId || !month) return res.status(400).json({ error: 'SiteId and Month required' });
    
    const result = await billingService.calculateSlaDeductions(req.orgId, siteId, month);
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/v1/finance/invoices
router.get('/invoices', async (req, res, next) => {
  try {
    const { status, clientId, division, page = 1, limit = 25 } = req.query;
    const where = { orgId: req.orgId };
    if (status) where.status = status;
    if (clientId) where.clientId = clientId;
    if (division) where.division = division;

    const { rows, count } = await Invoice.findAndCountAll({
      where, order: [['invoiceDate', 'DESC']], offset: (page - 1) * limit, limit: +limit
    });

    res.json({ invoices: rows, total: count, page: +page, pages: Math.ceil(count / limit) });
  } catch (err) { next(err); }
});

// POST /api/v1/finance/invoices
router.post('/invoices', authorize('super_admin', 'finance_mgr', 'it_finance', 'group_finance'), async (req, res, next) => {
  try {
    const count = await Invoice.count({ where: { orgId: req.orgId } });
    const fy = moment().month() >= 3 ? moment().year() : moment().year() - 1;
    const invoiceNumber = `INV/${fy}-${fy + 1}/${String(count + 1).padStart(5, '0')}`;

    const { subtotal, gstRate = 18, clientState, orgState = 'MH' } = req.body;
    let cgst = 0, sgst = 0, igst = 0;
    if (clientState === orgState) {
      cgst = subtotal * (gstRate / 2) / 100;
      sgst = subtotal * (gstRate / 2) / 100;
    } else {
      igst = subtotal * gstRate / 100;
    }
    const totalAmount = subtotal + cgst + sgst + igst;

    const invoice = await Invoice.create({
      ...req.body, orgId: req.orgId, invoiceNumber, cgst, sgst, igst, totalAmount, outstanding: totalAmount
    });
    res.status(201).json({ invoice });
  } catch (err) { next(err); }
});

// PUT /api/v1/finance/invoices/:id/payment
router.put('/invoices/:id/payment', async (req, res, next) => {
  try {
    const { amount, tdsDeducted = 0, paymentDate } = req.body;
    const invoice = await Invoice.findOne({ where: { id: req.params.id, orgId: req.orgId } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    invoice.paidAmount = parseFloat(invoice.paidAmount) + amount;
    invoice.tdsDeducted = parseFloat(invoice.tdsDeducted) + tdsDeducted;
    invoice.outstanding = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount) - parseFloat(invoice.tdsDeducted);
    invoice.paymentReceivedDate = paymentDate || new Date();

    if (invoice.outstanding <= 0) invoice.status = 'paid';
    else invoice.status = 'partially_paid';

    await invoice.save();
    res.json({ invoice });
  } catch (err) { next(err); }
});

// GET /api/v1/finance/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const monthStart = moment().startOf('month').format('YYYY-MM-DD');

    const [mtdInvoiced, totalOutstanding, overdue60] = await Promise.all([
      Invoice.sum('totalAmount', { where: { orgId: req.orgId, invoiceDate: { [Op.gte]: monthStart } } }),
      Invoice.sum('outstanding', { where: { orgId: req.orgId, status: { [Op.in]: ['sent', 'partially_paid', 'overdue'] } } }),
      Invoice.sum('outstanding', { where: { orgId: req.orgId, status: 'overdue', dueDate: { [Op.lt]: moment().subtract(60, 'days').toDate() } } })
    ]);

    const collected = await Invoice.sum('paidAmount', { where: { orgId: req.orgId, paymentReceivedDate: { [Op.gte]: monthStart } } });

    res.json({
      mtdInvoiced: mtdInvoiced || 0,
      mtdCollected: collected || 0,
      totalOutstanding: totalOutstanding || 0,
      overdue60Days: overdue60 || 0,
      collectionRate: mtdInvoiced ? Math.round((collected / mtdInvoiced) * 100) : 0
    });
  } catch (err) { next(err); }
});

// GET /api/v1/finance/collections — billed / collected / outstanding summary + list
router.get('/collections', async (req, res, next) => {
  try {
    const [billed, collected, outstanding] = await Promise.all([
      Invoice.sum('totalAmount', { where: { orgId: req.orgId } }),
      Invoice.sum('paidAmount',  { where: { orgId: req.orgId } }),
      Invoice.sum('outstanding', { where: { orgId: req.orgId } })
    ]);
    const invoices = await Invoice.findAll({
      where: { orgId: req.orgId },
      attributes: ['id', 'invoiceNumber', 'clientName', 'totalAmount', 'paidAmount', 'outstanding', 'status', 'dueDate']
    });
    res.json({
      summary: {
        totalBilled: billed || 0,
        totalCollected: collected || 0,
        totalOutstanding: outstanding || 0,
        collectionRate: billed ? Math.round(((collected || 0) / billed) * 100) : 0
      },
      invoices
    });
  } catch (err) { next(err); }
});

// POST /api/v1/finance/invoices/:id/reminder — mark a payment reminder sent
router.post('/invoices/:id/reminder', authorize('super_admin', 'finance_mgr', 'it_finance', 'group_finance', 'admin'), async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ where: { id: req.params.id, orgId: req.orgId } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    await Invoice.update({ lastReminderAt: new Date() }, { where: { id: req.params.id, orgId: req.orgId } });
    res.json({ message: 'Payment reminder recorded', invoiceNumber: invoice.invoiceNumber, sentAt: new Date() });
  } catch (err) { next(err); }
});

// GET /api/v1/finance/invoices/:id/pdf — printable invoice (HTML the browser saves as PDF)
router.get('/invoices/:id/pdf', async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ where: { id: req.params.id, orgId: req.orgId } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    const inv = invoice.toJSON ? invoice.toJSON() : invoice;
    const money = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${inv.invoiceNumber}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;max-width:760px;margin:24px auto;padding:0 24px;}
  .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #1e5fa8;padding-bottom:16px;margin-bottom:24px;}
  .brand{font-size:24px;font-weight:800;color:#1e5fa8;}
  h1{font-size:20px;margin:0 0 4px;} .muted{color:#64748b;font-size:13px;}
  table{width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;}
  th{background:#f1f5f9;text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;}
  td{padding:10px;border-bottom:1px solid #f1f5f9;}
  .totals{margin-left:auto;width:300px;} .totals td{border:none;padding:6px 10px;}
  .grand{font-weight:800;font-size:16px;border-top:2px solid #1e5fa8;}
  .badge{display:inline-block;padding:3px 12px;border-radius:20px;font-size:12px;font-weight:700;background:#dcfce7;color:#16a34a;}
  @media print{.noprint{display:none;}}
</style></head><body>
  <div class="hdr">
    <div><div class="brand">NKAIZEN</div><div class="muted">Workforce Management</div></div>
    <div style="text-align:right"><h1>TAX INVOICE</h1><div class="muted">${inv.invoiceNumber}</div>
      <div class="muted">Date: ${inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN') : '—'}</div>
      <div class="badge">${(inv.status || 'sent').toUpperCase()}</div></div>
  </div>
  <div><strong>Bill To:</strong><br>${inv.clientName || 'Client'}<br><span class="muted">Due: ${inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : '—'}</span></div>
  <table>
    <thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>
      <tr><td>${inv.description || 'Services rendered'}</td><td style="text-align:right">${money(inv.subtotal)}</td></tr>
    </tbody>
  </table>
  <table class="totals">
    <tr><td>Subtotal</td><td style="text-align:right">${money(inv.subtotal)}</td></tr>
    ${inv.igst ? `<tr><td>IGST</td><td style="text-align:right">${money(inv.igst)}</td></tr>` :
    `<tr><td>CGST</td><td style="text-align:right">${money(inv.cgst)}</td></tr><tr><td>SGST</td><td style="text-align:right">${money(inv.sgst)}</td></tr>`}
    <tr class="grand"><td>Total</td><td style="text-align:right">${money(inv.totalAmount)}</td></tr>
    <tr><td>Paid</td><td style="text-align:right">${money(inv.paidAmount)}</td></tr>
    <tr><td>Outstanding</td><td style="text-align:right">${money(inv.outstanding)}</td></tr>
  </table>
  <p class="muted" style="margin-top:30px;text-align:center">This is a computer-generated invoice. <span class="noprint">Use your browser's Print → Save as PDF.</span></p>
</body></html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) { next(err); }
});

// GET /api/v1/finance/aging
router.get('/aging', async (req, res, next) => {
  try {
    const today = new Date();
    const invoices = await Invoice.findAll({
      where: { orgId: req.orgId, status: { [Op.in]: ['sent', 'partially_paid', 'overdue'] }, outstanding: { [Op.gt]: 0 } },
      attributes: ['clientName', 'outstanding', 'dueDate', 'invoiceNumber']
    });

    const aging = {};
    for (const inv of invoices) {
      const daysOverdue = Math.max(0, Math.ceil((today - new Date(inv.dueDate)) / (1000 * 60 * 60 * 24)));
      const bucket = daysOverdue <= 30 ? '0-30' : daysOverdue <= 60 ? '30-60' : daysOverdue <= 90 ? '60-90' : '90+';

      if (!aging[inv.clientName]) aging[inv.clientName] = { '0-30': 0, '30-60': 0, '60-90': 0, '90+': 0, total: 0 };
      aging[inv.clientName][bucket] += parseFloat(inv.outstanding);
      aging[inv.clientName].total += parseFloat(inv.outstanding);
    }

    res.json({ aging });
  } catch (err) { next(err); }
});

module.exports = router;
