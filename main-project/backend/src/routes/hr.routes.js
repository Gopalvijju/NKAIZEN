const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Employee = require('../models/Employee.model');
const User = require('../models/User.model');
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/hr/employees
router.get('/employees', async (req, res, next) => {
  try {
    const { division, sector, siteId, status, grade, search, page = 1, limit = 50 } = req.query;
    const filter = { orgId: req.orgId };
    if (division) filter.division = division;
    if (sector) filter.sector = sector;
    if (siteId) filter.siteId = siteId;
    if (status) filter.status = status;
    if (grade) filter.grade = grade;
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { empCode: { $regex: search, $options: 'i' } },
      { phone: { $regex: search } }
    ];

    const skip = (page - 1) * limit;
    const [employees, total] = await Promise.all([
      Employee.find(filter).sort({ empCode: 1 }).skip(skip).limit(+limit).select('-documents'),
      Employee.countDocuments(filter)
    ]);

    res.json({ employees, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// GET /api/v1/hr/employees/stats
router.get('/employees/stats', async (req, res, next) => {
  try {
    const stats = await Employee.aggregate([
      { $match: { orgId: req.orgId, status: 'active' } },
      { $group: {
        _id: { division: '$division', sector: '$sector' },
        count: { $sum: 1 },
        avgCtc: { $avg: '$ctc' }
      }}
    ]);

    const total = await Employee.countDocuments({ orgId: req.orgId, status: 'active' });
    const onNotice = await Employee.countDocuments({ orgId: req.orgId, status: 'notice_period' });
    const exited = await Employee.countDocuments({
      orgId: req.orgId, status: 'exited',
      exitDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }
    });

    res.json({ total, onNotice, exitedThisMonth: exited, byDivisionSector: stats });
  } catch (err) { next(err); }
});

// GET /api/v1/hr/employees/:id
router.get('/employees/:id', async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ _id: req.params.id, orgId: req.orgId })
      .populate('siteId', 'siteName city')
      .populate('managerId', 'name empCode');
    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    res.json({ employee });
  } catch (err) { next(err); }
});

// POST /api/v1/hr/employees
router.post('/employees', authorize('super_admin', 'hr_mgr', 'it_hr', 'group_hr'), [
  body('name').notEmpty(),
  body('phone').notEmpty(),
  body('division').isIn(['IT', 'NonIT']),
  body('sector').notEmpty(),
  body('designation').notEmpty(),
  body('grade').notEmpty(),
  body('employmentType').isIn(['permanent', 'contractual', 'third_party', 'intern']),
  body('joiningDate').isISO8601()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const count = await Employee.countDocuments({ orgId: req.orgId });
    const empCode = `EMP-${String(count + 1).padStart(4, '0')}`;

    const employee = await Employee.create({ ...req.body, orgId: req.orgId, empCode });

    // Auto-create a login account for the new employee
    let loginCredentials = null;
    try {
      const last4 = String(req.body.phone || '0000').slice(-4);
      const loginEmail = (req.body.email || `${empCode}@${req.orgId}.nkaizen.local`).toLowerCase();
      const tempPassword = `Welcome@${last4}`;

      const existing = await User.findOne({ orgId: req.orgId, email: loginEmail });
      if (!existing) {
        await User.create({
          orgId: req.orgId,
          name: req.body.name,
          email: loginEmail,
          phone: req.body.phone,
          passwordHash: await User.hashPassword(tempPassword),
          role: 'employee',
          mustChangePassword: true,
          employeeId: employee._id
        });
        loginCredentials = { email: loginEmail, tempPassword };
      }
    } catch (e) {
      logger.warn(`Employee created but login account failed for ${empCode}: ${e.message}`);
    }

    res.status(201).json({ employee, loginCredentials });
  } catch (err) { next(err); }
});

// PUT /api/v1/hr/employees/:id
router.put('/employees/:id', authorize('super_admin', 'hr_mgr', 'it_hr', 'group_hr'), async (req, res, next) => {
  try {
    const employee = await Employee.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    res.json({ employee });
  } catch (err) { next(err); }
});

// PUT /api/v1/hr/employees/:id/transfer
router.put('/employees/:id/transfer', authorize('super_admin', 'hr_mgr', 'ops_mgr'), async (req, res, next) => {
  try {
    const { newSiteId, newDepartment, effectiveDate: _effectiveDate, reason: _reason } = req.body;
    const employee = await Employee.findOne({ _id: req.params.id, orgId: req.orgId });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    employee.siteId = newSiteId || employee.siteId;
    employee.department = newDepartment || employee.department;
    await employee.save();

    res.json({ employee, message: 'Transfer recorded' });
  } catch (err) { next(err); }
});

// PUT /api/v1/hr/employees/:id/exit
router.put('/employees/:id/exit', authorize('super_admin', 'hr_mgr', 'it_hr'), async (req, res, next) => {
  try {
    const { exitDate, exitReason } = req.body;
    const employee = await Employee.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: 'exited', exitDate, exitReason } },
      { new: true }
    );
    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    res.json({ employee, message: 'Exit processed' });
  } catch (err) { next(err); }
});

module.exports = router;
