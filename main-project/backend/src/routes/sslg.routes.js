const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const sslgService = require('../services/sslgService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/sslg/contract/:id/latest
router.get('/contract/:id/latest', async (req, res, next) => {
  try {
    const log = await sslgService.calculateDailyMetrics(req.orgId, req.params.id);
    res.json({ log });
  } catch (err) { next(err); }
});

// GET /api/v1/sslg/contract/:id/history
router.get('/contract/:id/history', async (req, res, next) => {
  try {
    const history = await sslgService.getContractHistory(req.orgId, req.params.id, req.query.days || 30);
    res.json({ history });
  } catch (err) { next(err); }
});

// GET /api/v1/sslg/contract/:id/credits
router.get('/contract/:id/credits', async (req, res, next) => {
  try {
    const credits = await sslgService.calculateServiceCredits(req.orgId, req.params.id, req.query.month);
    res.json({ credits });
  } catch (err) { next(err); }
});

module.exports = router;
