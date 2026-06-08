const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const analyticsService = require('../services/analyticsService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/analytics/attrition-risk
router.get('/attrition-risk', authorize('super_admin', 'hr_mgr', 'ceo'), async (req, res, next) => {
  try {
    const riskData = await analyticsService.getAttritionRisk(req.orgId);
    res.json({
      timestamp: new Date(),
      count: riskData.length,
      data: riskData
    });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/payroll-anomalies
router.get('/payroll-anomalies', authorize('super_admin', 'finance_mgr', 'ceo'), async (req, res, next) => {
  try {
    const { month } = req.query;
    const anomalies = await analyticsService.getPayrollAnomalies(req.orgId, month);
    res.json({ month, anomalies });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/overview — top-line BI KPIs
router.get('/overview', authorize('super_admin', 'master', 'admin', 'hr_mgr', 'ceo'), async (req, res, next) => {
  try {
    const overview = await analyticsService.getOverview(req.orgId);
    res.json({ overview });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/workforce-trends?months=6
router.get('/workforce-trends', authorize('super_admin', 'master', 'admin', 'hr_mgr', 'ceo'), async (req, res, next) => {
  try {
    const months = Math.min(Number(req.query.months) || 6, 24);
    const trend = await analyticsService.getWorkforceTrends(req.orgId, months);
    res.json({ trend });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/cost-analysis?month=YYYY-MM
router.get('/cost-analysis', authorize('super_admin', 'master', 'admin', 'finance_mgr', 'ceo'), async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const analysis = await analyticsService.getCostAnalysis(req.orgId, month);
    res.json({ analysis });
  } catch (err) { next(err); }
});

module.exports = router;
