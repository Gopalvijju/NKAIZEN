const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const Organization = require('../models/Organization.model');
const { createTenant, verifyEmail } = require('../services/onboardingService');

function checkValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Keep the prior 400 contract; surface the first message for clarity
    res.status(400).json({ error: errors.array()[0].msg || 'Invalid input', errors: errors.array() });
    return false;
  }
  return true;
}

// GET /api/v1/public/branding/:orgId
router.get('/branding/:orgId', async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.params.orgId });
    if (!org) {
      // Return default branding if org not found
      return res.json({
        branding: {
          primaryColor: '#1e5fa8',
          secondaryColor: '#534ab7',
          accentColor: '#f59e0b',
          logoUrl: '/assets/logo-default.png'
        }
      });
    }
    res.json({ branding: org.settings.branding, name: org.name });
  } catch (err) { next(err); }
});

// POST /api/v1/public/register  (unauthenticated — validate strictly)
router.post('/register', [
  body('name').isString().trim().notEmpty().isLength({ max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 128 }),
  body('mobile').isString().trim().matches(/^[+0-9][0-9 ()-]{6,18}$/),
  body('companyName').isString().trim().notEmpty().isLength({ max: 160 })
], async (req, res, next) => {
  try {
    if (!checkValidation(req, res)) return;
    const { name, email, password, mobile, companyName } = req.body;
    const result = await createTenant(name, email, password, mobile, companyName);
    res.status(201).json({ message: 'OTP sent to email', orgId: result.orgId });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// POST /api/v1/public/verify-email  (unauthenticated)
router.post('/verify-email', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().trim().isLength({ min: 4, max: 8 })
], async (req, res, next) => {
  try {
    if (!checkValidation(req, res)) return;
    const { email, otp } = req.body;
    const { token, orgId } = await verifyEmail(email, otp);
    res.json({ token, orgId, nextStep: '/register/company' });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

module.exports = router;
