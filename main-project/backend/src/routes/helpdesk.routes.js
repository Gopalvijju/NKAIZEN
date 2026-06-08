const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Helpdesk = require('../models/Helpdesk.model');
const mongoose = require('mongoose'); // Fix 5: ObjectId validation

const HR_ROLES = ['super_admin', 'master', 'admin', 'hr_mgr'];

// Fix 1 & 4: allowlists for query params
const VALID_STATUSES = ['open', 'in_progress', 'resolved', 'closed', 'on_hold'];
const VALID_CATEGORIES = ['payroll', 'hr', 'attendance', 'it_support', 'general', 'grievance'];
const VALID_SORT_FIELDS = ['-createdAt', 'createdAt', '-priority', 'priority', '-status', 'status', '-updatedAt', 'updatedAt'];

router.use(authenticate);
router.use(orgIsolation);

// ── Validation helper ──────────────────────────────────────────────────────
function validateTicketBody(body) {
  const { category, subject, description, priority } = body;
  const errors = [];
  const validPriorities = ['low', 'medium', 'high', 'critical'];

  if (!category || !VALID_CATEGORIES.includes(category)) errors.push('Valid category is required.');
  if (!subject || String(subject).trim().length < 5) errors.push('Subject must be at least 5 characters.');
  if (!description || String(description).trim().length < 10) errors.push('Description must be at least 10 characters.');
  if (priority && !validPriorities.includes(priority)) errors.push('Invalid priority value.');

  return errors;
}

// ── GET /helpdesk/tickets ──────────────────────────────────────────────────
// Employee sees own tickets; HR roles see all
// Supports: ?status=open&category=hr&search=text&page=1&limit=20&sort=-createdAt
router.get('/tickets', async (req, res, next) => {
  try {
    const { status, category, search, page = 1, limit = 20, sort = '-createdAt' } = req.query;

    const query = { orgId: req.orgId };

    // Role-based scoping
    if (!HR_ROLES.includes(req.user.role)) {
      query.employeeId = req.user.employeeId || req.user._id;
    }

    // Fix 1: allowlist validation for status and category
    if (status && VALID_STATUSES.includes(status)) query.status = status;
    if (category && VALID_CATEGORIES.includes(category)) query.category = category;

    // Fix 2: escape regex metacharacters to prevent ReDoS
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { ticketNumber: { $regex: escapedSearch, $options: 'i' } },
        { subject: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    // Fix 3: bound limit and page to safe ranges
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 200);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;

    // Fix 4: allowlist sort field
    const safeSort = VALID_SORT_FIELDS.includes(sort) ? sort : '-createdAt';

    const [tickets, total] = await Promise.all([
      Helpdesk.find(query)
        .populate('employeeId', 'name empCode')
        .sort(safeSort)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Helpdesk.countDocuments(query)
    ]);

    res.json({ tickets, total, page: safePage, limit: safeLimit });
  } catch (err) { next(err); }
});

// ── GET /helpdesk/tickets/:id ──────────────────────────────────────────────
router.get('/tickets/:id', async (req, res, next) => {
  try {
    // Fix 5: validate ObjectId before querying
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }
    const q = { _id: req.params.id, orgId: req.orgId };
    if (!HR_ROLES.includes(req.user.role)) {
      q.employeeId = req.user.employeeId || req.user._id;
    }
    const ticket = await Helpdesk.findOne(q)
      .populate('employeeId', 'name empCode')
      .lean();
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ ticket });
  } catch (err) { next(err); }
});

// ── POST /helpdesk/tickets ─────────────────────────────────────────────────
router.post('/tickets', async (req, res, next) => {
  try {
    const errors = validateTicketBody(req.body);
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    // Fix 7: collision-resistant ticket number (base-36 timestamp + 4 random chars)
    const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const ticket = await Helpdesk.create({
      category: req.body.category,
      subject: String(req.body.subject).trim(),
      description: String(req.body.description).trim(),
      priority: req.body.priority || 'medium',
      orgId: req.orgId,
      ticketNumber,
      employeeId: req.user.employeeId || req.user._id,
      status: 'open'
    });
    res.status(201).json({ ticket });
  } catch (err) { next(err); }
});

// ── PATCH /helpdesk/tickets/:id/status ────────────────────────────────────
// HR-only: update status and resolution notes
router.patch('/tickets/:id/status', async (req, res, next) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) {
      return res.status(403).json({ error: 'Only HR staff can update ticket status.' });
    }

    // Fix 5: validate ObjectId before querying
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    if (!req.body.status || !VALID_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ error: 'Valid status is required.' });
    }

    // Fix 6: build mongo update object; clear resolvedAt when ticket is reopened
    const mongoUpdate = { $set: { status: req.body.status } };
    if (req.body.notes !== undefined) {
      mongoUpdate.$set.resolutionNotes = String(req.body.notes).trim();
    }
    if (['resolved', 'closed'].includes(req.body.status)) {
      mongoUpdate.$set.resolvedAt = new Date();
    }
    const reopenStatuses = ['open', 'in_progress', 'on_hold'];
    if (reopenStatuses.includes(req.body.status)) {
      mongoUpdate.$unset = { resolvedAt: '' };
    }

    const ticket = await Helpdesk.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      mongoUpdate,
      { new: true }
    ).populate('employeeId', 'name empCode').lean();

    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ ticket });
  } catch (err) { next(err); }
});

// ── DELETE /helpdesk/tickets/:id ──────────────────────────────────────────
// HR-admin only: delete a ticket (soft flag or hard delete)
router.delete('/tickets/:id', async (req, res, next) => {
  try {
    const adminRoles = ['super_admin', 'master', 'admin'];
    if (!adminRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Only administrators can delete tickets.' });
    }
    // Fix 5: validate ObjectId before querying
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }
    const ticket = await Helpdesk.findOneAndDelete({ _id: req.params.id, orgId: req.orgId });
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ message: `Ticket ${ticket.ticketNumber} deleted successfully.` });
  } catch (err) { next(err); }
});

// ── GET /helpdesk/stats ────────────────────────────────────────────────────
// HR only: summary stats
router.get('/stats', async (req, res, next) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const [total, open, inProgress, resolved, closed, onHold] = await Promise.all([
      Helpdesk.countDocuments({ orgId: req.orgId }),
      Helpdesk.countDocuments({ orgId: req.orgId, status: 'open' }),
      Helpdesk.countDocuments({ orgId: req.orgId, status: 'in_progress' }),
      Helpdesk.countDocuments({ orgId: req.orgId, status: 'resolved' }),
      Helpdesk.countDocuments({ orgId: req.orgId, status: 'closed' }),
      Helpdesk.countDocuments({ orgId: req.orgId, status: 'on_hold' })
    ]);
    res.json({ stats: { total, open, inProgress, resolved, closed, onHold } });
  } catch (err) { next(err); }
});

module.exports = router;
