const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const User = require('../models/User.model');
const rateLimit = require('express-rate-limit');

router.use(authenticate);
router.use(orgIsolation);
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })); // 100 requests per 15 min per user
router.get('/', authorize('super_admin', 'hr_mgr', 'group_hr'), async (req, res, next) => {
  try {
    const users = await User.find({ orgId: req.orgId }).select('-refreshTokens');
    res.json({ users });
  } catch (err) { next(err); }
});

router.post('/', authorize('super_admin', 'hr_mgr'), async (req, res, next) => {
  try {
    const { password, ...userData } = req.body;
    userData.orgId = req.orgId;
    userData.passwordHash = await User.hashPassword(password);
    const user = await User.create(userData);
    res.status(201).json({ user });
  } catch (err) { next(err); }
});

router.get('/me', (req, res) => {
  res.json({ user: req.user });
});

router.patch('/profile', async (req, res, next) => {
  try {
    const allowedUpdates = ['name', 'phone', 'language', 'avatar'];
    const updates = Object.keys(req.body);
    const isValidOperation = updates.every(u => allowedUpdates.includes(u));

    if (!isValidOperation) return res.status(400).json({ error: 'Invalid updates' });

    // Apply updates
    updates.forEach(u => req.user[u] = req.body[u]);
    await req.user.save();

    // Audit log
    const UserAudit = require('../models/UserAudit.model');
    await UserAudit.create({
      userId: req.user._id,
      orgId: req.orgId,
      action: 'profile_update',
      changedFields: updates,
      performedBy: req.user._id,
      timestamp: new Date()
    });

    res.json({ user: req.user });
  } catch (err) { next(err); }
});

router.get('/organization', authorize('super_admin', 'admin', 'client_admin'), async (req, res, next) => {
  try {
    const Organization = require('../models/Organization.model');
    const org = await Organization.findOne({ orgId: req.orgId });
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    res.json({ organization: org });
  } catch (err) { next(err); }
});

// Password change endpoint
router.patch('/password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both currentPassword and newPassword are required' });
    const isMatch = await req.user.comparePassword(currentPassword);
    if (!isMatch) return res.status(401).json({ error: 'Current password incorrect' });
    req.user.passwordHash = await User.hashPassword(newPassword);
    // Invalidate existing refresh tokens for security
    req.user.refreshTokens = [];
    await req.user.save();
    // Audit log
    const UserAudit = require('../models/UserAudit.model');
    await UserAudit.create({
      userId: req.user._id,
      orgId: req.orgId,
      action: 'password_change',
      changedFields: ['passwordHash'],
      performedBy: req.user._id,
      timestamp: new Date()
    });
    res.json({ message: 'Password updated successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
