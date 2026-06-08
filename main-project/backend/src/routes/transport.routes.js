const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const TransportRequest = require('../models/TransportRequest.model');

router.use(authenticate);
router.use(orgIsolation);

// Requests
router.get('/requests', async (req, res, next) => {
  try {
    const query = { orgId: req.orgId };
    const superRoles = ['super_admin', 'master', 'admin', 'ops_mgr'];
    if (!superRoles.includes(req.user.role)) {
      query.employeeId = req.user.employeeId || req.user._id;
    }
    const requests = await TransportRequest.find(query)
      .populate('employeeId', 'name empCode')
      .populate('driverId', 'name');
    res.json({ requests });
  } catch (err) { next(err); }
});

router.post('/requests', async (req, res, next) => {
  try {
    const request = await TransportRequest.create({ 
      ...req.body, 
      orgId: req.orgId,
      employeeId: req.user.employeeId || req.user._id
    });
    res.status(201).json({ request });
  } catch (err) { next(err); }
});

router.patch('/requests/:id', async (req, res, next) => {
  try {
    const request = await TransportRequest.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    res.json({ request });
  } catch (err) { next(err); }
});

module.exports = router;
