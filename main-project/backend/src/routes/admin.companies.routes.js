const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const Organization = require('../models/Organization.model');
const Employee = require('../models/Employee.model');
const Site = require('../models/Site.model');
const { generateResumeLink, createTenant } = require('../services/onboardingService');

router.use(authenticate);
router.use(authorize('master', 'super_admin'));

// GET /api/v1/admin/companies
router.get('/', async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { gstNumber: { $regex: search, $options: 'i' } },
      { 'address.city': { $regex: search, $options: 'i' } }
    ];
    if (status) query['onboarding.status'] = status;

    const skip = (page - 1) * limit;
    const [orgs, total] = await Promise.all([
      Organization.find(query).select('-payoutConfig.razorpayxKeySecret').skip(skip).limit(+limit).lean(),
      Organization.countDocuments(query)
    ]);

    const orgIds = orgs.map(o => o.orgId);
    const [siteCounts, empCounts] = await Promise.all([
      Site.aggregate([{ $match: { orgId: { $in: orgIds } } }, { $group: { _id: '$orgId', count: { $sum: 1 } } }]),
      Employee.aggregate([{ $match: { orgId: { $in: orgIds }, status: 'active' } }, { $group: { _id: '$orgId', count: { $sum: 1 } } }])
    ]);

    const siteMap = Object.fromEntries(siteCounts.map(s => [s._id, s.count]));
    const empMap = Object.fromEntries(empCounts.map(e => [e._id, e.count]));

    const result = orgs.map(o => ({
      ...o,
      sitesCount: siteMap[o.orgId] || 0,
      employeesCount: empMap[o.orgId] || 0
    }));

    res.json({ companies: result, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/companies  (manual tenant creation)
router.post('/', async (req, res, next) => {
  try {
    const { name, email, gstNumber, address, companyType, plan } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' });

    const tempPass = Math.random().toString(36).slice(2, 10) + 'A1!';
    const result = await createTenant(name, email, tempPass, req.body.mobile || '', name);

    await Organization.updateOne({ orgId: result.orgId }, {
      $set: {
        gstNumber, address, companyType,
        'subscription.plan': plan || 'basic',
        'onboarding.status': 'active',
        'onboarding.completedSteps': [1,2,3,4,5],
        'onboarding.currentStep': 5
      }
    });

    res.status(201).json({ orgId: result.orgId, tempPassword: tempPass });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// GET /api/v1/admin/companies/:orgId
router.get('/:orgId', async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.params.orgId })
      .select('-payoutConfig.razorpayxKeySecret').lean();
    if (!org) return res.status(404).json({ error: 'Company not found' });

    const [sites, employeesCount] = await Promise.all([
      Site.find({ orgId: req.params.orgId }).lean(),
      Employee.countDocuments({ orgId: req.params.orgId, status: 'active' })
    ]);

    res.json({ company: { ...org, sites, employeesCount } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/admin/companies/:orgId
router.patch('/:orgId', async (req, res, next) => {
  try {
    const forbidden = ['orgId', 'payoutConfig.razorpayxKeySecret'];
    const update = { $set: {} };
    for (const [k, v] of Object.entries(req.body)) {
      if (!forbidden.includes(k)) update.$set[k] = v;
    }
    await Organization.updateOne({ orgId: req.params.orgId }, update);
    res.json({ updated: true });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/companies/:orgId/resume-link
router.post('/:orgId/resume-link', async (req, res, next) => {
  try {
    const result = await generateResumeLink(req.params.orgId);
    res.json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

module.exports = router;
