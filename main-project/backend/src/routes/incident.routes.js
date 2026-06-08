const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Incident = require('../models/Incident.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/incidents
router.get('/', async (req, res, next) => {
  try {
    const incidents = await Incident.find({ orgId: req.orgId })
      .populate('siteId', 'siteName')
      .populate('reportedBy', 'name')
      .sort({ createdAt: -1 });
    res.json({ incidents });
  } catch (err) { next(err); }
});

// POST /api/v1/incidents
router.post('/', async (req, res, next) => {
  try {
    const incident = await Incident.create({
      ...req.body,
      orgId: req.orgId,
      reportedBy: req.user._id
    });
    res.status(201).json({ incident });
  } catch (err) { next(err); }
});

// PATCH /api/v1/incidents/:id/resolve
router.patch('/:id/resolve', async (req, res, next) => {
  try {
    const incident = await Incident.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { 
        $set: { 
          status: 'resolved', 
          resolvedBy: req.user._id,
          resolvedDate: new Date(),
          actionTaken: req.body.actionTaken 
        } 
      },
      { new: true }
    );
    res.json({ incident });
  } catch (err) { next(err); }
});

module.exports = router;
