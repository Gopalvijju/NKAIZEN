const router = require('express').Router();
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User.model');
const Organization = require('../models/Organization.model');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

// ── Auth-specific rate limiter: 10 attempts per IP per 15 minutes ────────────
// This is stricter than the global 500/15min limit to prevent brute force.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 1000 : 10,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'development'
});

// POST /api/v1/auth/login
router.post('/login', authLimiter, [
  body('email').notEmpty().withMessage('Email or Username is required'),
  body('password').notEmpty()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email: identifier, password, orgId } = req.body;

    // Search by email or a literal match if identifier is 'master_admin'
    const query = { orgId: orgId || { $exists: true } };
    let searchEmail = identifier.trim().toLowerCase();

    // Support common usernames by mapping them to their emails
    const usernameMap = {
      'master_admin': 'master_admin@nkaizen.com',
      'admin': 'admin@nkaizen.com',
      'hr_mgr': 'hr_mgr@nkaizen.com',
      'sales_mgr': 'sales_mgr@nkaizen.com',
      'employee': 'employee@nkaizen.com'
    };

    if (!searchEmail.includes('@') && usernameMap[searchEmail]) {
      searchEmail = usernameMap[searchEmail];
    }

    query.email = searchEmail;

    const user = await User.findOne(query);

    if (!user) {
      logger.warn(`Login failed: user not found for identifier [${searchEmail}]`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.warn(`Login failed: password mismatch for user [${searchEmail}]`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isActive) return res.status(403).json({ error: 'Account deactivated' });

    const accessToken = jwt.sign(
      { userId: user._id, role: user.role, orgId: user.orgId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
    );

    user.refreshTokens.push(refreshToken);
    user.lastLogin = new Date();
    await user.save();

    logger.info(`Login success: [${searchEmail}] role=[${user.role}]`);

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user._id, name: user.name, email: user.email,
        role: user.role, sector: user.sector, division: user.division,
        orgId: user.orgId, language: user.language, avatar: user.avatar,
        employeeId: user.employeeId
      }
    });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/refresh
// Rotates the refresh token on every use — prevents permanent token theft.
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Rotate: remove old token, issue new one
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);

    const newAccessToken = jwt.sign(
      { userId: user._id, role: user.role, orgId: user.orgId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const newRefreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
    );

    user.refreshTokens.push(newRefreshToken);
    await user.save();

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/logout
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (req.user && req.user.refreshTokens) {
      req.user.refreshTokens = req.user.refreshTokens.filter(t => t !== refreshToken);
      await req.user.save();
    }
    res.json({ message: 'Logged out' });
  } catch (err) { next(err); }
});

// GET /api/v1/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// GET /api/v1/auth/branches
// Returns subscribed branch locations for this org
// Used by the welcome/home screen branch dropdown
router.get('/branches', authenticate, async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.orgId }).lean();
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });

    const subscribed = (org.branches || [])
      .filter(b => b.subscriptionActive)
      .map(b => ({ name: b.name, location: b.location }));

    res.json({ branches: subscribed });
  } catch (err) { next(err); }
});

module.exports = router;
