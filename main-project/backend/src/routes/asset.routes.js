const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Asset = require('../models/Asset.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/assets
router.get('/', async (req, res, next) => {
  try {
    const assets = await Asset.find({ orgId: req.orgId })
      .populate('currentAssignee', 'name empCode')
      .populate('location', 'siteName');
    res.json({ assets });
  } catch (err) { next(err); }
});

// POST /api/v1/assets
router.post('/', authorize('super_admin', 'admin', 'ops_mgr'), async (req, res, next) => {
  try {
    const asset = await Asset.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ asset });
  } catch (err) { next(err); }
});

// PATCH /api/v1/assets/:id/assign
router.patch('/:id/assign', authorize('super_admin', 'admin', 'ops_mgr'), async (req, res, next) => {
  try {
    const { employeeId, siteId } = req.body;
    const asset = await Asset.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { 
        $set: { 
          status: 'assigned', 
          currentAssignee: employeeId,
          location: siteId 
        } 
      },
      { new: true }
    );
    res.json({ asset });
  } catch (err) { next(err); }
});

// PATCH /api/v1/assets/:id/return
router.patch('/:id/return', authorize('super_admin', 'admin', 'ops_mgr'), async (req, res, next) => {
  try {
    const asset = await Asset.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { 
        $set: { 
          status: 'in_store', 
          currentAssignee: null 
        } 
      },
      { new: true }
    );
    res.json({ asset });
  } catch (err) { next(err); }
});

module.exports = router;
