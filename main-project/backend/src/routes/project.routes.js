const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Project = require('../models/Project.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/projects
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ orgId: req.orgId })
      .populate('managerId', 'name empCode')
      .sort({ createdAt: -1 });
    res.json({ projects });
  } catch (err) { next(err); }
});

// POST /api/v1/projects
router.post('/', authorize('super_admin', 'master', 'admin', 'manager'), async (req, res, next) => {
  try {
    const project = await Project.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ project });
  } catch (err) { next(err); }
});

// GET /api/v1/projects/assignments/me — Employee's own project history
// MUST be registered before /:id so Express doesn't treat "assignments" as an id param
router.get('/assignments/me', async (req, res, next) => {
  try {
    const empId = req.user.employeeId || req.user._id;
    if (!empId) return res.json({ assignments: [] });

    const projects = await Project.find({
      orgId: req.orgId,
      teamMembers: empId
    })
      .select('name clientName status startDate endDate location')
      .lean();

    const assignments = projects.map(p => ({
      projectId: p._id,
      projectName: p.name,
      clientName: p.clientName || 'N/A',
      role: 'Team Member',
      location: p.location || 'N/A',
      startDate: p.startDate,
      endDate: p.endDate || null,
      status: p.status === 'active' ? 'active'
        : p.status === 'completed' ? 'completed'
          : 'on_hold'
    }));

    res.json({ assignments });
  } catch (err) { next(err); }
});

// GET /api/v1/projects/:id
router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, orgId: req.orgId })
      .populate('managerId', 'name empCode')
      .populate('teamMembers', 'name empCode designation');
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ project });
  } catch (err) { next(err); }
});

module.exports = router;
