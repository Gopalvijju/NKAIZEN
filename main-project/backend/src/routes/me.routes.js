const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Employee = require('../models/Employee.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /me — current user profile, enriched with the linked employee record
router.get('/', async (req, res, next) => {
  try {
    const base = req.user || {};
    let employee = null;

    // Find the employee linked to this login (by employeeId, then email, then phone)
    const orgId = req.orgId || base.orgId;
    if (base.employeeId) {
      employee = await Employee.findOne({ _id: base.employeeId, orgId }).lean();
    }
    if (!employee && base.email) {
      employee = await Employee.findOne({ orgId, email: base.email }).lean();
    }
    if (!employee && base.phone) {
      employee = await Employee.findOne({ orgId, phone: base.phone }).lean();
    }

    // Merge: token identity + employee profile fields the UI expects
    const user = {
      ...base,
      ...(employee ? {
        empCode: employee.empCode,
        name: employee.name || base.name,
        email: employee.email || base.email,
        phone: employee.phone || base.phone,
        designation: employee.designation,
        division: employee.division || base.division,
        sector: employee.sector,
        grade: employee.grade,
        joiningDate: employee.joiningDate,
        siteId: employee.siteId,
        bankDetails: employee.bankDetails
      } : {})
    };

    res.json({ user });
  } catch (err) { next(err); }
});

// GET /me/payslips — payroll history for the authenticated employee
router.get('/payslips', async (req, res, next) => {
  try {
    // Stub: real implementation would query PayrollRegister
    res.json({ payslips: [] });
  } catch (err) {
    next(err);
  }
});

// GET /me/leave — leave balances and recent leave requests
router.get('/leave', async (req, res, next) => {
  try {
    // Stub: real implementation would query Leave model
    res.json({
      leaveBalance: { casual: 0, sick: 0, annual: 0 },
      requests: []
    });
  } catch (err) {
    next(err);
  }
});

// POST /me/leave — submit a leave request
router.post('/leave', async (req, res, next) => {
  try {
    const { leaveType, fromDate, toDate, reason } = req.body;
    if (!leaveType || !fromDate || !toDate || !reason) {
      return res.status(400).json({ error: 'leaveType, fromDate, toDate, and reason are required' });
    }
    const validTypes = ['casual', 'sick', 'annual', 'unpaid'];
    if (!validTypes.includes(leaveType)) {
      return res.status(400).json({ error: `leaveType must be one of: ${validTypes.join(', ')}` });
    }

    const from = new Date(fromDate);
    const to = new Date(toDate);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      return res.status(400).json({ error: 'fromDate and toDate must be valid dates' });
    }
    if (to < from) {
      return res.status(400).json({ error: 'toDate must be on or after fromDate' });
    }

    const days = Math.round((to - from) / (1000 * 60 * 60 * 24)) + 1;

    const request = {
      _id: `LR-${Date.now()}`,
      employeeId: req.user.id || req.user._id,
      leaveType,
      fromDate,
      toDate,
      days,
      reason,
      status: 'pending',
      appliedAt: new Date().toISOString()
    };

    // Stub: real implementation would persist to a Leave model
    res.status(201).json({ request });
  } catch (err) {
    next(err);
  }
});

// GET /me/attendance — last 30 days attendance records
router.get('/attendance', async (req, res, next) => {
  try {
    const employeeId = req.user.employeeId || req.user.id || req.user._id;
    // Stub: real implementation would query Attendance model filtered by employeeId + date range
    void employeeId;
    res.json({ records: [] });
  } catch (err) {
    next(err);
  }
});

// GET /me/documents — employee documents
router.get('/documents', async (req, res, next) => {
  try {
    // Stub: real implementation would query Document model
    res.json({ documents: [] });
  } catch (err) {
    next(err);
  }
});

// PUT /me/change-password — change authenticated user's password
router.put('/change-password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'newPassword must be at least 8 characters' });
    }

    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    res.json({ message: 'Password updated' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
