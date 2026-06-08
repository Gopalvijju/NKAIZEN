const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Project = require('../models/Project.model');
const Sprint = require('../models/Sprint.model');
const Issue = require('../models/Issue.model');
const Inventory = require('../models/Inventory.model');

router.use(authenticate);
router.use(orgIsolation);

// Projects
router.get('/projects', async (req, res, next) => {
  try {
    const projects = await Project.find({ orgId: req.orgId }).populate('managerId', 'name');
    res.json({ projects });
  } catch (err) { next(err); }
});

router.post('/projects', async (req, res, next) => {
  try {
    const project = await Project.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ project });
  } catch (err) { next(err); }
});

// Sprints
router.get('/projects/:projectId/sprints', async (req, res, next) => {
  try {
    const sprints = await Sprint.find({ orgId: req.orgId, projectId: req.params.projectId });
    res.json({ sprints });
  } catch (err) { next(err); }
});

router.post('/sprints', async (req, res, next) => {
  try {
    const sprint = await Sprint.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ sprint });
  } catch (err) { next(err); }
});

// Issues (Bug Tracking)
router.get('/issues', async (req, res, next) => {
  try {
    const { projectId, sprintId, type, status } = req.query;
    const filter = { orgId: req.orgId };
    if (projectId) filter.projectId = projectId;
    if (sprintId) filter.sprintId = sprintId;
    if (type) filter.type = type;
    if (status) filter.status = status;

    const issues = await Issue.find(filter)
      .populate('assigneeId', 'name')
      .populate('projectId', 'name code');
    res.json({ issues });
  } catch (err) { next(err); }
});

router.post('/issues', async (req, res, next) => {
  try {
    const issue = await Issue.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ issue });
  } catch (err) { next(err); }
});

router.put('/issues/:id', async (req, res, next) => {
  try {
    const issue = await Issue.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true }
    );
    res.json({ issue });
  } catch (err) { next(err); }
});

// Inventory (IT Assets)
router.get('/inventory', async (req, res, next) => {
  try {
    const { category, status } = req.query;
    const filter = { orgId: req.orgId };
    if (category) filter.category = category;
    if (status) filter.status = status;

    const inventory = await Inventory.find(filter).sort({ updatedAt: -1 });
    res.json({ inventory });
  } catch (err) { next(err); }
});

router.post('/inventory', async (req, res, next) => {
  try {
    const item = await Inventory.create({ ...req.body, orgId: req.orgId, lastUpdatedBy: req.user._id });
    res.status(201).json({ item });
  } catch (err) { next(err); }
});

router.put('/inventory/:id', async (req, res, next) => {
  try {
    const item = await Inventory.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { ...req.body, lastUpdatedBy: req.user._id } },
      { new: true }
    );
    res.json({ item });
  } catch (err) { next(err); }
});

module.exports = router;
