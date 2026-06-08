const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const SiteSurvey = require('../models/SiteSurvey.model');
const Lead = require('../models/Lead.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/crm/surveys
router.get('/', async (req, res, next) => {
  try {
    const surveys = await SiteSurvey.find({ orgId: req.orgId })
      .populate('leadId', 'companyName leadNumber')
      .populate('surveyorId', 'name')
      .sort({ updatedAt: -1 });
    res.json(surveys);
  } catch (err) { next(err); }
});

// GET /api/v1/crm/surveys/lead/:leadId
router.get('/lead/:leadId', async (req, res, next) => {
  try {
    const survey = await SiteSurvey.findOne({ orgId: req.orgId, leadId: req.params.leadId })
      .populate('surveyorId', 'name');
    res.json(survey);
  } catch (err) { next(err); }
});

// POST /api/v1/crm/surveys
router.post('/', async (req, res, next) => {
  try {
    const survey = await SiteSurvey.create({
      ...req.body,
      orgId: req.orgId,
      surveyorId: req.user._id
    });
    
    // Update Lead stage if needed
    await Lead.findOneAndUpdate(
      { _id: req.body.leadId, orgId: req.orgId },
      { $set: { stage: 'site_survey' } }
    );

    res.status(201).json(survey);
  } catch (err) { next(err); }
});

// PUT /api/v1/crm/surveys/:id
router.put('/:id', async (req, res, next) => {
  try {
    const survey = await SiteSurvey.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    if (!survey) return res.status(404).json({ error: 'Survey not found' });
    res.json(survey);
  } catch (err) { next(err); }
});

module.exports = router;
