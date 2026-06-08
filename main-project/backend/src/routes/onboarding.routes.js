const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const { saveStep } = require('../services/onboardingService');
const Organization = require('../models/Organization.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/onboarding/state
router.get('/state', async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.orgId })
      .select('-payoutConfig.razorpayxKeySecret').lean();
    if (!org) return res.status(404).json({ error: 'Organisation not found' });
    // Orgs created before the onboarding flow have no sub-document — treat as already set up
    const onboarding = org.onboarding || { currentStep: 5, completedSteps: [1, 2, 3, 4, 5], status: 'active' };
    res.json({ currentStep: onboarding.currentStep, completedSteps: onboarding.completedSteps, status: onboarding.status, org });
  } catch (err) { next(err); }
});

// PATCH /api/v1/onboarding/step/:step
router.patch('/step/:step', async (req, res, next) => {
  try {
    const step = parseInt(req.params.step, 10);
    if (![2, 3, 4, 5].includes(step)) return res.status(400).json({ error: 'Invalid step (2–5 only)' });
    const result = await saveStep(req.orgId, step, req.body);
    res.json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

module.exports = router;
