const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Reimbursement = require('../models/Reimbursement.model');

router.use(authenticate);
router.use(orgIsolation);

// Get claims
router.get('/claims', async (req, res, next) => {
  try {
    const query = { orgId: req.orgId };
    const superRoles = ['super_admin', 'master', 'admin', 'finance_mgr'];
    if (!superRoles.includes(req.user.role)) {
      query.employeeId = req.user.employeeId || req.user._id;
    }
    const claims = await Reimbursement.find(query).populate('employeeId', 'name empCode');
    res.json({ claims });
  } catch (err) { next(err); }
});

router.post('/claims', async (req, res, next) => {
  try {
    const claim = await Reimbursement.create({ 
      ...req.body, 
      orgId: req.orgId,
      employeeId: req.user.employeeId || req.user._id
    });
    res.status(201).json({ claim });
  } catch (err) { next(err); }
});

router.patch('/claims/:id/status', authorize('super_admin', 'admin', 'finance_mgr', 'hr_mgr'), async (req, res, next) => {
  try {
    const claim = await Reimbursement.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: req.body.status, financeRemarks: req.body.remarks, processedAt: new Date() } },
      { new: true }
    );
    res.json({ claim });
  } catch (err) { next(err); }
});

module.exports = router;
