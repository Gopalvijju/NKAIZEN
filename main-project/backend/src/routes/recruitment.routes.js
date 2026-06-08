const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const JobPosting = require('../models/JobPosting.model');
const Candidate = require('../models/Candidate.model');

router.use(authenticate);
router.use(orgIsolation);

// Jobs
router.get('/jobs', async (req, res, next) => {
  try {
    const jobs = await JobPosting.find({ orgId: req.orgId });
    res.json({ jobs });
  } catch (err) { next(err); }
});

router.post('/jobs', authorize('super_admin', 'hr_mgr', 'admin'), async (req, res, next) => {
  try {
    const job = await JobPosting.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ job });
  } catch (err) { next(err); }
});

// Candidates
router.get('/candidates', authorize('super_admin', 'hr_mgr', 'admin'), async (req, res, next) => {
  try {
    const candidates = await Candidate.find({ orgId: req.orgId }).populate('jobPostingId');
    res.json({ candidates });
  } catch (err) { next(err); }
});

router.post('/candidates', async (req, res, next) => {
  try {
    const candidate = await Candidate.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ candidate });
  } catch (err) { next(err); }
});

router.patch('/candidates/:id/status', authorize('super_admin', 'hr_mgr', 'admin'), async (req, res, next) => {
  try {
    const candidate = await Candidate.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: req.body.status } },
      { new: true }
    );
    res.json({ candidate });
  } catch (err) { next(err); }
});

// ── Employee Requisitions (Sales → HR) ─────────────────────────────────────
const SALES_ROLES   = ['super_admin', 'master', 'admin', 'manager', 'sales_mgr'];
const HR_VIEW_ROLES = ['super_admin', 'master', 'admin', 'hr_mgr', 'hr_admin', 'hr'];

// POST /api/v1/recruitment/requisitions
router.post('/requisitions', async (req, res, next) => {
  try {
    if (!SALES_ROLES.includes(req.user.role)) {
      return res.status(403).json({ error: 'Sales/Manager access only.' });
    }
    const { role, count, location, reason, urgency } = req.body;
    if (!role || !count || !location) {
      return res.status(400).json({ error: 'role, count and location are required.' });
    }
    const parsedCount = Number(count);
    if (!parsedCount || parsedCount < 1 || parsedCount > 500 || !Number.isInteger(parsedCount)) {
      return res.status(400).json({ error: 'Count must be a whole number between 1 and 500.' });
    }
    const requisition = await JobPosting.create({
      orgId:       req.orgId,
      title:       role,
      department:  'Field Operations',
      openings:    parsedCount,
      location,
      description: reason || 'Employee requirement raised by sales team.',
      urgency:     urgency || 'normal',
      type:        'requisition',
      raisedBy:    req.user._id,
      status:      'open'
    });
    res.status(201).json({ requisition });
  } catch (err) { next(err); }
});

// GET /api/v1/recruitment/requisitions — HR sees all; Sales sees own
router.get('/requisitions', async (req, res, next) => {
  try {
    const query = { orgId: req.orgId, type: 'requisition' };
    if (!HR_VIEW_ROLES.includes(req.user.role)) {
      query.raisedBy = req.user._id;
    }
    const requisitions = await JobPosting.find(query).sort('-createdAt').lean();
    res.json({ requisitions });
  } catch (err) { next(err); }
});

// POST /api/v1/recruitment/candidates/:id/offer — make an offer to a candidate
router.post('/candidates/:id/offer', authorize('super_admin', 'hr_mgr', 'admin'), async (req, res, next) => {
  try {
    const { designation, ctc, joiningDate, grade } = req.body;
    if (!designation || !ctc || !joiningDate) {
      return res.status(400).json({ error: 'designation, ctc and joiningDate are required' });
    }
    const candidate = await Candidate.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: 'offered', offer: { designation, ctc: Number(ctc), joiningDate, grade: grade || 'G3', offeredAt: new Date() } } },
      { new: true }
    );
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
    res.json({ message: 'Offer extended', candidate, offer: candidate.offer });
  } catch (err) { next(err); }
});

// GET /api/v1/recruitment/candidates/:id/offer-letter — printable offer letter (HTML)
router.get('/candidates/:id/offer-letter', async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ _id: req.params.id, orgId: req.orgId }).lean();
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
    const o = candidate.offer || {};
    const money = (v) => '₹' + Number(v || 0).toLocaleString('en-IN');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Offer Letter — ${candidate.name}</title>
<style>
  body{font-family:Georgia,'Times New Roman',serif;color:#1e293b;max-width:720px;margin:32px auto;padding:0 28px;line-height:1.7;}
  .hdr{border-bottom:3px solid #1e5fa8;padding-bottom:14px;margin-bottom:24px;}
  .brand{font-size:24px;font-weight:800;color:#1e5fa8;font-family:Arial,sans-serif;} .muted{color:#64748b;font-size:13px;}
  h1{font-size:18px;text-align:center;margin:24px 0;} .sig{margin-top:48px;}
  table{margin:16px 0;font-size:14px;} td{padding:4px 16px 4px 0;}
  @media print{.noprint{display:none;}}
</style></head><body>
  <div class="hdr"><div class="brand">NKAIZEN Services</div><div class="muted">Workforce Management · ${new Date().toLocaleDateString('en-IN')}</div></div>
  <h1>Letter of Offer</h1>
  <p>Dear <strong>${candidate.name}</strong>,</p>
  <p>We are pleased to offer you the position of <strong>${o.designation || '—'}</strong> at NKAIZEN Services. The details of your offer are below:</p>
  <table>
    <tr><td><strong>Designation</strong></td><td>${o.designation || '—'}</td></tr>
    <tr><td><strong>Grade</strong></td><td>${o.grade || '—'}</td></tr>
    <tr><td><strong>Annual CTC</strong></td><td>${money(o.ctc)}</td></tr>
    <tr><td><strong>Date of Joining</strong></td><td>${o.joiningDate ? new Date(o.joiningDate).toLocaleDateString('en-IN') : '—'}</td></tr>
  </table>
  <p>This offer is subject to satisfactory background verification and submission of required documents. Please sign and return a copy of this letter to confirm your acceptance.</p>
  <p>We look forward to welcoming you to the team.</p>
  <div class="sig"><p>Sincerely,<br><br><strong>HR Department</strong><br>NKAIZEN Services</p></div>
  <p class="muted" style="text-align:center;margin-top:32px">Computer-generated offer letter. <span class="noprint">Use Print → Save as PDF.</span></p>
</body></html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) { next(err); }
});

// POST /api/v1/recruitment/candidates/:id/onboard — handoff payload for HR to create employee
router.post('/candidates/:id/onboard', authorize('super_admin', 'hr_mgr', 'admin'), async (req, res, next) => {
  try {
    const candidate = await Candidate.findOneAndUpdate(
      { _id: req.params.id, orgId: req.orgId },
      { $set: { status: 'hired' } },
      { new: true }
    );
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
    const o = candidate.offer || {};
    // Payload HR can POST to /hr/employees to create the employee record
    const handoff = {
      name: candidate.name,
      phone: candidate.phone,
      email: candidate.email,
      designation: o.designation || 'Staff',
      division: 'NonIT',
      sector: req.body.sector || 'Security',
      grade: o.grade || 'G3',
      joiningDate: o.joiningDate || new Date().toISOString().slice(0, 10),
      employmentType: 'permanent',
      ctc: o.ctc || 0
    };
    res.json({ message: 'Candidate marked hired — ready for HR onboarding', handoff });
  } catch (err) { next(err); }
});

module.exports = router;
