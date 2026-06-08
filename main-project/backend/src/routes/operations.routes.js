const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Site = require('../models/Site.model');
const Attendance = require('../models/Attendance.model');
const Maintenance = require('../models/Maintenance.model');
const Vehicle = require('../models/Vehicle.model');
const Inventory = require('../models/Inventory.model');
const moment = require('moment');

const siteHealthService = require('../services/siteHealthService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/operations/war-room
router.get('/war-room', async (req, res, next) => {
  try {
    const health = await siteHealthService.getLiveSiteHealth(req.orgId);
    res.json({ health });
  } catch (err) { next(err); }
});

// ═══ INVENTORY ═══════════════════════════════════════════════════════════════

// GET /api/v1/operations/inventory
router.get('/inventory', async (req, res, next) => {
  try {
    const { category, status, search } = req.query;
    const filter = { orgId: req.orgId };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const items = await Inventory.find(filter).sort({ name: 1 });
    res.json({ items });
  } catch (err) { next(err); }
});

// POST /api/v1/operations/inventory
router.post('/inventory', async (req, res, next) => {
  try {
    const item = await Inventory.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ item });
  } catch (err) { next(err); }
});

// PUT /api/v1/operations/inventory/:id
router.put('/inventory/:id', async (req, res, next) => {
  try {
    const item = await Inventory.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json({ item });
  } catch (err) { next(err); }
});

// ═══ SITES ═══════════════════════════════════════════════════════════════════

// GET /api/v1/operations/sites
router.get('/sites', async (req, res, next) => {
  try {
    const { division, sector, status, page = 1, limit = 50 } = req.query;
    const filter = { orgId: req.orgId };
    if (division) filter.division = division;
    if (sector) filter.sector = sector;
    if (status) filter.status = status;

    const [sites, total] = await Promise.all([
      Site.find(filter).sort({ siteName: 1 }).skip((page - 1) * limit).limit(+limit).populate('supervisorId', 'name phone'),
      Site.countDocuments(filter)
    ]);

    res.json({ sites, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// GET /api/v1/operations/sites/:id
router.get('/sites/:id', async (req, res, next) => {
  try {
    const site = await Site.findOne({ _id: req.params.id, orgId: req.orgId })
      .populate('supervisorId', 'name phone email')
      .populate('contractId');
    if (!site) return res.status(404).json({ error: 'Site not found' });
    res.json({ site });
  } catch (err) { next(err); }
});

// POST /api/v1/operations/sites
router.post('/sites', async (req, res, next) => {
  try {
    const count = await Site.countDocuments({ orgId: req.orgId });
    const siteCode = `SITE-${String(count + 1).padStart(3, '0')}`;
    const site = await Site.create({ ...req.body, orgId: req.orgId, siteCode });
    res.status(201).json({ site });
  } catch (err) { next(err); }
});

// PUT /api/v1/operations/sites/:id
router.put('/sites/:id', async (req, res, next) => {
  try {
    const site = await Site.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    if (!site) return res.status(404).json({ error: 'Site not found' });
    res.json({ site });
  } catch (err) { next(err); }
});

// ═══ DEPLOYMENT STATUS ═══════════════════════════════════════════════════════

// GET /api/v1/operations/deployment
router.get('/deployment', async (req, res, next) => {
  try {
    const today = moment().startOf('day').toDate();
    const sites = await Site.find({ orgId: req.orgId, status: 'active', sector: { $in: ['Security', 'Facility'] } });

    const deployment = [];
    for (const site of sites) {
      const presentCount = await Attendance.countDocuments({
        orgId: req.orgId, siteId: site._id, date: today, status: { $in: ['present', 'on_duty'] }
      });
      const absentCount = await Attendance.countDocuments({
        orgId: req.orgId, siteId: site._id, date: today, status: 'absent'
      });

      deployment.push({
        siteId: site._id,
        siteName: site.siteName,
        clientName: site.clientName,
        sector: site.sector,
        sanctionedStrength: site.sanctionedStrength,
        deployedStrength: presentCount,
        absent: absentCount,
        slaStatus: presentCount >= site.sanctionedStrength * 0.9 ? 'healthy' : presentCount >= site.sanctionedStrength * 0.8 ? 'warning' : 'breach'
      });
    }

    res.json({ date: today, deployment, totalSites: sites.length });
  } catch (err) { next(err); }
});

// ═══ IT PROJECTS ═════════════════════════════════════════════════════════════

// GET /api/v1/operations/it-projects
router.get('/it-projects', async (req, res, next) => {
  try {
    // Placeholder — would connect to a Project model
    res.json({ projects: [], message: 'IT Projects module' });
  } catch (err) { next(err); }
});

// ═══ WORK ORDERS ═════════════════════════════════════════════════════════════

// GET /api/v1/operations/work-orders
router.get('/work-orders', async (req, res, next) => {
  try {
    res.json({ workOrders: [], message: 'Work Orders module' });
  } catch (err) { next(err); }
});

// ═══ INCIDENTS ═══════════════════════════════════════════════════════════════

// POST /api/v1/operations/incidents
router.post('/incidents', async (req, res, next) => {
  try {
    res.status(201).json({ incident: req.body, message: 'Incident logged' });
  } catch (err) { next(err); }
});

// ═══ MAINTENANCE (FACILITY) ══════════════════════════════════════════════════
router.get('/maintenance', async (req, res, next) => {
  try {
    const tasks = await Maintenance.find({ orgId: req.orgId }).populate('siteId', 'siteName');
    res.json({ tasks });
  } catch (err) { next(err); }
});

router.post('/maintenance', async (req, res, next) => {
  try {
    const task = await Maintenance.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ task });
  } catch (err) { next(err); }
});

// ═══ FLEET (TRANSPORT) ═══════════════════════════════════════════════════════
router.get('/fleet', async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ orgId: req.orgId }).populate('driverId', 'name phone');
    res.json({ vehicles });
  } catch (err) { next(err); }
});

router.post('/fleet', async (req, res, next) => {
  try {
    const vehicle = await Vehicle.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ vehicle });
  } catch (err) { next(err); }
});

module.exports = router;
