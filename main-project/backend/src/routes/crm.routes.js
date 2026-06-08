const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Lead = require('../models/Lead.model');
const Account = require('../models/Account.model');
const Contract = require('../models/Contract.model');
const License = require('../models/License.model');
const Billing = require('../models/Billing.model');
const Receipt = require('../models/Receipt.model');
const ClientAttendance = require('../models/ClientAttendance.model');
const { body, validationResult } = require('express-validator');

router.use(authenticate);
router.use(orgIsolation);

// ═══ LEADS ═══════════════════════════════════════════════════════════════════

// GET /api/v1/crm/leads
router.get('/leads', async (req, res, next) => {
  try {
    const { stage, division, sector, assignedTo, status, page = 1, limit = 25 } = req.query;
    const filter = { orgId: req.orgId };
    if (stage) filter.stage = stage;
    if (division) filter.division = division;
    if (sector) filter.sector = sector;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (status) filter.status = status;

    const skip = (page - 1) * limit;
    const [leads, total] = await Promise.all([
      Lead.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(+limit).populate('assignedTo', 'name email'),
      Lead.countDocuments(filter)
    ]);

    res.json({ leads, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// GET /api/v1/crm/leads/pipeline
router.get('/leads/pipeline', async (req, res, next) => {
  try {
    const { division } = req.query;
    const filter = { orgId: req.orgId, status: 'active' };
    if (division) filter.division = division;

    const pipeline = await Lead.aggregate([
      { $match: filter },
      { $group: { _id: '$stage', count: { $sum: 1 }, totalValue: { $sum: '$estimatedValue' } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({ pipeline });
  } catch (err) { next(err); }
});

// POST /api/v1/crm/leads
router.post('/leads', [
  body('companyName').notEmpty(),
  body('sector').notEmpty(),
  body('division').isIn(['IT', 'NonIT'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const count = await Lead.countDocuments({ orgId: req.orgId });
    const leadNumber = `LEAD-${String(count + 1).padStart(5, '0')}`;

    const lead = await Lead.create({ ...req.body, orgId: req.orgId, leadNumber });
    res.status(201).json({ lead });
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/leads/:id
router.put('/leads/:id', async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    res.json({ lead });
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/leads/:id/stage
router.put('/leads/:id/stage', [body('stage').notEmpty()], async (req, res, next) => {
  try {
    const { stage } = req.body;
    const lead = await Lead.findOne({ _id: req.params.id, orgId: req.orgId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    lead.stage = stage;
    lead.lastContactDate = new Date();

    // Trigger: If won, create account + contract
    if (stage === 'won' && lead.status !== 'won') {
      lead.status = 'won';

      // Create Account
      const accCount = await Account.countDocuments({ orgId: req.orgId });
      const account = await Account.create({
        orgId: req.orgId,
        accountNumber: `ACC-${String(accCount + 1).padStart(5, '0')}`,
        companyName: lead.companyName,
        industry: lead.industry,
        companySize: lead.companySize,
        website: lead.website,
        gstNumber: lead.gstNumber,
        billingAddress: lead.address,
        city: lead.city,
        state: lead.state,
        divisions: [lead.division],
        activeServices: lead.serviceType,
        accountManagerId: lead.assignedTo,
        contacts: [{
          name: lead.contactName || 'Primary Contact',
          email: lead.contactEmail,
          phone: lead.contactPhone,
          designation: lead.designation,
          isPrimary: true
        }],
        status: 'active'
      });

      // Create Draft Contract
      const conCount = await Contract.countDocuments({ orgId: req.orgId });
      const contract = await Contract.create({
        orgId: req.orgId,
        contractNumber: `${lead.division || 'NK'}-${new Date().getFullYear()}-${String(conCount + 1).padStart(4, '0')}`,
        leadId: lead._id,
        accountId: account._id,
        title: `${lead.companyName} - ${lead.sector} Service Contract`,
        division: lead.division,
        sector: lead.sector,
        serviceType: lead.serviceType,
        clientName: lead.companyName,
        clientGst: lead.gstNumber,
        contractValue: lead.estimatedValue || 0,
        startDate: new Date(),
        endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        status: 'draft',
        createdBy: req.user._id
      });

      lead.accountId = account._id;
      lead.contractId = contract._id;
    }

    await lead.save();
    res.json({ lead });
  } catch (err) { next(err); }
});

// POST /api/v1/crm/leads/:id/activities
router.post('/leads/:id/activities', async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, orgId: req.orgId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    lead.activities.push({ ...req.body, performedBy: req.user._id });
    lead.lastContactDate = new Date();
    await lead.save();

    res.status(201).json({ activity: lead.activities[lead.activities.length - 1] });
  } catch (err) { next(err); }
});

// DELETE /api/v1/crm/leads/:id
router.delete('/leads/:id', authorize('super_admin', 'sales_mgr', 'group_sales'), async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndDelete({ _id: req.params.id, orgId: req.orgId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    res.json({ message: 'Lead deleted' });
  } catch (err) { next(err); }
});

// ═══ ACCOUNTS ════════════════════════════════════════════════════════════════

// GET /api/v1/crm/accounts
router.get('/accounts', async (req, res, next) => {
  try {
    const { status, division, page = 1, limit = 25 } = req.query;
    const filter = { orgId: req.orgId };
    if (status) filter.status = status;
    if (division) filter.divisions = division;

    const [accounts, total] = await Promise.all([
      Account.find(filter).sort({ companyName: 1 }).skip((page - 1) * limit).limit(+limit).populate('accountManagerId', 'name email'),
      Account.countDocuments(filter)
    ]);

    res.json({ accounts, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// GET /api/v1/crm/accounts/:id
router.get('/accounts/:id', async (req, res, next) => {
  try {
    const account = await Account.findOne({ _id: req.params.id, orgId: req.orgId })
      .populate('accountManagerId', 'name email')
      .populate('contractIds')
      .populate('siteIds');
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json({ account });
  } catch (err) { next(err); }
});

// POST /api/v1/crm/accounts
router.post('/accounts', [body('companyName').notEmpty()], async (req, res, next) => {
  try {
    const count = await Account.countDocuments({ orgId: req.orgId });
    const accountNumber = `ACC-${String(count + 1).padStart(5, '0')}`;
    const account = await Account.create({ ...req.body, orgId: req.orgId, accountNumber });
    res.status(201).json({ account });
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/accounts/:id
router.put('/accounts/:id', async (req, res, next) => {
  try {
    const account = await Account.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json({ account });
  } catch (err) { next(err); }
});

// ═══ CONTRACTS ═══════════════════════════════════════════════════════════════

// GET /api/v1/crm/contracts
router.get('/contracts', async (req, res, next) => {
  try {
    const { status, division, expiringInDays, page = 1, limit = 25 } = req.query;
    const filter = { orgId: req.orgId };
    if (status) filter.status = status;
    if (division) filter.division = division;
    if (expiringInDays) {
      const future = new Date();
      future.setDate(future.getDate() + parseInt(expiringInDays));
      filter.endDate = { $lte: future, $gte: new Date() };
      filter.status = 'active';
    }

    const [contracts, total] = await Promise.all([
      Contract.find(filter).sort({ endDate: 1 }).skip((page - 1) * limit).limit(+limit),
      Contract.countDocuments(filter)
    ]);

    res.json({ contracts, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// POST /api/v1/crm/contracts
router.post('/contracts', [
  body('title').notEmpty(),
  body('clientName').notEmpty(),
  body('division').isIn(['IT', 'NonIT']),
  body('startDate').isISO8601(),
  body('endDate').isISO8601(),
  body('contractValue').isNumeric()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const count = await Contract.countDocuments({ orgId: req.orgId });
    const contractNumber = `${req.body.division || 'NK'}-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const contract = await Contract.create({
      ...req.body, orgId: req.orgId, contractNumber, createdBy: req.user._id
    });
    res.status(201).json({ contract });
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/contracts/:id
router.put('/contracts/:id', async (req, res, next) => {
  try {
    const contract = await Contract.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    res.json({ contract });
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/contracts/:id/status
router.put('/contracts/:id/status', async (req, res, next) => {
  try {
    const contract = await Contract.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: req.body.status } },
      { new: true }
    );
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    res.json({ contract });
  } catch (err) { next(err); }
});

// ═══ LICENSES ════════════════════════════════════════════════════════════════
router.get('/licenses', async (req, res, next) => {
  try {
    const licenses = await License.find({ orgId: req.orgId }).populate('clientId', 'companyName');
    res.json(licenses);
  } catch (err) { next(err); }
});

router.post('/licenses', async (req, res, next) => {
  try {
    const license = await License.create({ ...req.body, orgId: req.orgId });
    res.status(201).json(license);
  } catch (err) { next(err); }
});

// ═══ ATTENDANCE ══════════════════════════════════════════════════════════════
router.get('/attendance', async (req, res, next) => {
  try {
    const attendance = await ClientAttendance.find({ orgId: req.orgId }).populate('clientId', 'companyName');
    res.json(attendance);
  } catch (err) { next(err); }
});

router.post('/attendance', async (req, res, next) => {
  try {
    const record = await ClientAttendance.create({ ...req.body, orgId: req.orgId });
    res.status(201).json(record);
  } catch (err) { next(err); }
});

// ═══ BILLING ═════════════════════════════════════════════════════════════════
router.get('/billing', async (req, res, next) => {
  try {
    const bills = await Billing.find({ orgId: req.orgId }).populate('clientId', 'companyName');
    res.json(bills);
  } catch (err) { next(err); }
});

router.post('/billing/generate', async (req, res, next) => {
  try {
    const bill = await Billing.create({ ...req.body, orgId: req.orgId, status: 'generated' });
    res.status(201).json(bill);
  } catch (err) { next(err); }
});

// ═══ RECEIPTS ════════════════════════════════════════════════════════════════
router.get('/receipts', async (req, res, next) => {
  try {
    const receipts = await Receipt.find({ orgId: req.orgId }).populate('clientId', 'companyName');
    res.json(receipts);
  } catch (err) { next(err); }
});

router.post('/receipts', async (req, res, next) => {
  try {
    const receipt = await Receipt.create({ ...req.body, orgId: req.orgId });
    res.status(201).json(receipt);
  } catch (err) { next(err); }
});

module.exports = router;
