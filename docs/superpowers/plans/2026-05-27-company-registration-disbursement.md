# Company Registration & Instant Salary Disbursement — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 5-step SaaS onboarding wizard, master admin company panel, and RazorpayX instant payroll disbursement as one connected flow.

**Architecture:** Progressive server-side creation — each wizard step persists immediately. Org exists in `setup` state until all 5 steps complete; planEnforcement middleware blocks other routes until active. RazorpayX payouts replace the existing NEFT batch file.

**Tech Stack:** Node.js/Express, Mongoose, Razorpay SDK v2.9.6, bcryptjs, jsonwebtoken, nodemailer, Angular 17 (inline templates/styles)

**Spec:** `docs/superpowers/specs/2026-05-27-company-registration-disbursement-design.md`

---

## File Map

**Create:**
- `backend/src/utils/crypto.js` — AES-256-GCM encrypt/decrypt helpers
- `backend/src/services/onboardingService.js` — createTenant, verifyEmail, saveStep, generateResumeLink
- `backend/src/services/razorpayxService.js` — getClient, ensureFundAccount, createPayout, verifyWebhookSignature
- `backend/src/routes/onboarding.routes.js` — GET /state, PATCH /step/2–5
- `backend/src/routes/admin.companies.routes.js` — company CRUD for master admin
- `backend/test/unit/onboardingService.test.js`
- `backend/test/unit/razorpayxService.test.js`
- `backend/test/integration.onboarding.test.js`
- `backend/test/integration.disburse.test.js`
- `frontend/src/app/features/onboarding/` (module + 5 step components)
- `frontend/src/app/features/admin/companies/` (list + profile components)
- `frontend/src/app/core/guards/setup.guard.ts`
- `frontend/src/app/core/services/onboarding.service.ts`

**Modify:**
- `backend/src/models/Organization.model.js` — add onboarding, payoutConfig, gstNumber, cin, pan, companyType
- `backend/src/models/Employee.model.js` — add razorpayFundAccountId
- `backend/src/models/User.model.js` — add emailOtpHash, emailOtpExpiry, emailVerified
- `backend/src/routes/public.routes.js` — add POST /register, POST /verify-email
- `backend/src/routes/payroll.routes.js` — add POST /disburse, POST /disburse/webhook
- `backend/src/middleware/mockData.js` — add mock entries for all new routes
- `backend/src/app.js` — mount onboarding + admin routes
- `frontend/src/app/app-routing.module.ts` — add /register and /admin/companies routes

---

## Task 1: Crypto utility

**Files:**
- Create: `backend/src/utils/crypto.js`

- [ ] **Step 1: Write the failing test**

```js
// backend/test/unit/crypto.test.js
const { encryptString, decryptString } = require('../../src/utils/crypto');

describe('crypto util', () => {
  beforeAll(() => { process.env.ENCRYPTION_KEY = 'a'.repeat(64); }); // 32 bytes hex

  test('round-trips a string', () => {
    const cipher = encryptString('secret-api-key');
    expect(cipher).not.toBe('secret-api-key');
    expect(decryptString(cipher)).toBe('secret-api-key');
  });

  test('two encryptions of same value differ (random IV)', () => {
    const a = encryptString('hello');
    const b = encryptString('hello');
    expect(a).not.toBe(b);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd "main-project/backend" && npx jest test/unit/crypto.test.js --no-coverage
```
Expected: `Cannot find module '../../src/utils/crypto'`

- [ ] **Step 3: Implement**

```js
// backend/src/utils/crypto.js
const crypto = require('crypto');

const ALG = 'aes-256-gcm';
const KEY = () => {
  const k = process.env.ENCRYPTION_KEY || '';
  if (k.length !== 64) throw new Error('ENCRYPTION_KEY must be 64 hex chars (32 bytes)');
  return Buffer.from(k, 'hex');
};

function encryptString(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALG, KEY(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString('hex'), enc.toString('hex'), tag.toString('hex')].join(':');
}

function decryptString(stored) {
  const [ivHex, encHex, tagHex] = stored.split(':');
  const decipher = crypto.createDecipheriv(ALG, KEY(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
}

module.exports = { encryptString, decryptString };
```

Add to `.env`:
```
ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000001
RAZORPAYX_KEY_ID=rzp_test_your_key
RAZORPAYX_KEY_SECRET=your_secret
RAZORPAYX_WEBHOOK_SECRET=your_webhook_secret
```

- [ ] **Step 4: Run tests**

```bash
npx jest test/unit/crypto.test.js --no-coverage
```
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add backend/src/utils/crypto.js backend/test/unit/crypto.test.js
git commit -m "feat: add AES-256-GCM crypto utility for encrypting API keys"
```

---

## Task 2: Model updates

**Files:**
- Modify: `backend/src/models/Organization.model.js`
- Modify: `backend/src/models/Employee.model.js`
- Modify: `backend/src/models/User.model.js`

- [ ] **Step 1: Update Organization model**

Open `backend/src/models/Organization.model.js`. Add these fields before the closing `}, {` of the schema definition (after the `branches` field):

```js
  gstNumber:   { type: String, trim: true },
  cin:         { type: String, trim: true },
  pan:         { type: String, trim: true },
  companyType: { type: String, enum: ['pvt_ltd','llp','proprietorship','partnership','public_ltd','other'] },

  onboarding: {
    currentStep:    { type: Number, default: 1 },
    completedSteps: [Number],
    status:         { type: String, enum: ['setup','active'], default: 'setup' }
  },

  payoutConfig: {
    mode:               { type: String, enum: ['own_razorpayx','nkaizen_managed'], default: 'nkaizen_managed' },
    razorpayxKeyId:     String,
    razorpayxKeySecret: String,
    bankAccount: {
      accountHolderName: String,
      accountNumber:     String,
      ifscCode:          String,
      bankName:          String
    }
  },
```

- [ ] **Step 2: Update Employee model**

In `backend/src/models/Employee.model.js`, add after the `ptApplicable` field (line ~86):

```js
  razorpayFundAccountId: String,
```

- [ ] **Step 3: Update User model**

In `backend/src/models/User.model.js`, add after the `deviceTokens` field (line ~33):

```js
  emailVerified:   { type: Boolean, default: false },
  emailOtpHash:    String,
  emailOtpExpiry:  Date,
  mustChangePassword: { type: Boolean, default: false },
```

- [ ] **Step 4: Verify server starts**

```bash
cd "main-project/backend" && LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2 && curl -s http://localhost:3000/health | grep ok && kill %1
```
Expected: `{"status":"ok",...}`

- [ ] **Step 5: Commit**

```bash
git add backend/src/models/Organization.model.js backend/src/models/Employee.model.js backend/src/models/User.model.js
git commit -m "feat: add onboarding, payoutConfig, and OTP fields to models"
```

---

## Task 3: onboardingService

**Files:**
- Create: `backend/src/services/onboardingService.js`

- [ ] **Step 1: Write failing unit tests**

```js
// backend/test/unit/onboardingService.test.js
jest.mock('../../src/models/User.model');
jest.mock('../../src/models/Organization.model');
jest.mock('nodemailer');

const User = require('../../src/models/User.model');
const Organization = require('../../src/models/Organization.model');
const nodemailer = require('nodemailer');

const mockTransport = { sendMail: jest.fn().mockResolvedValue({}) };
nodemailer.createTransport = jest.fn().mockReturnValue(mockTransport);

const { createTenant, verifyEmail } = require('../../src/services/onboardingService');

describe('onboardingService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('createTenant', () => {
    it('creates user and org, returns userId and orgId', async () => {
      User.findOne = jest.fn().mockResolvedValue(null);
      User.hashPassword = jest.fn().mockResolvedValue('hashed');
      const mockUser = { _id: 'uid1', save: jest.fn().mockResolvedValue(true) };
      User.mockImplementation(() => mockUser);
      const mockOrg = { orgId: 'secureguard-001', save: jest.fn().mockResolvedValue(true) };
      Organization.mockImplementation(() => mockOrg);

      const result = await createTenant('Arvind', 'a@test.com', 'Pass@123', '9876543210', 'SecureGuard');
      expect(result).toHaveProperty('orgId');
      expect(mockTransport.sendMail).toHaveBeenCalledTimes(1);
    });

    it('throws if email already registered', async () => {
      User.findOne = jest.fn().mockResolvedValue({ _id: 'existing' });
      await expect(createTenant('A', 'dup@test.com', 'p', '9', 'Org'))
        .rejects.toThrow('Email already registered');
    });
  });

  describe('verifyEmail', () => {
    it('throws if OTP expired', async () => {
      const bcrypt = require('bcryptjs');
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);
      User.findOne = jest.fn().mockResolvedValue({
        emailOtpExpiry: new Date(Date.now() - 1000),
        emailOtpHash: 'hash'
      });
      await expect(verifyEmail('a@test.com', '123456')).rejects.toThrow('OTP expired');
    });
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npx jest test/unit/onboardingService.test.js --no-coverage
```
Expected: `Cannot find module '../../src/services/onboardingService'`

- [ ] **Step 3: Implement**

```js
// backend/src/services/onboardingService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User.model');
const Organization = require('../models/Organization.model');
const logger = require('../utils/logger');

function makeOrgId(companyName) {
  const slug = companyName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 20);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${slug}-${suffix}`;
}

function makeOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getMailer() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

async function createTenant(name, email, password, mobile, companyName) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw Object.assign(new Error('Email already registered'), { status: 409 });

  const otp = makeOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

  const orgId = makeOrgId(companyName);
  const passwordHash = await User.hashPassword(password);

  const user = new User({
    orgId, name, email: email.toLowerCase(), phone: mobile,
    passwordHash, role: 'super_admin',
    emailOtpHash: otpHash, emailOtpExpiry: otpExpiry, emailVerified: false
  });
  await user.save();

  const org = new Organization({
    orgId, name: companyName,
    slug: orgId,
    contact: { email: email.toLowerCase(), phone: mobile },
    onboarding: { currentStep: 1, completedSteps: [1], status: 'setup' }
  });
  await org.save();

  try {
    await getMailer().sendMail({
      from: process.env.SMTP_USER,
      to: email,
      subject: 'NKAIZEN — Verify your email',
      text: `Your verification code is: ${otp}\n\nThis code expires in 15 minutes.`
    });
  } catch (e) {
    logger.warn('OTP email failed (non-fatal):', e.message);
  }

  return { orgId, userId: user._id.toString() };
}

async function verifyEmail(email, otp) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  if (!user.emailOtpHash) throw Object.assign(new Error('No OTP pending'), { status: 400 });
  if (user.emailOtpExpiry < new Date()) throw Object.assign(new Error('OTP expired'), { status: 400 });

  const valid = await bcrypt.compare(otp, user.emailOtpHash);
  if (!valid) throw Object.assign(new Error('Invalid OTP'), { status: 400 });

  user.emailVerified = true;
  user.emailOtpHash = undefined;
  user.emailOtpExpiry = undefined;
  await user.save();

  const token = jwt.sign(
    { userId: user._id, role: user.role, orgId: user.orgId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  return { token, orgId: user.orgId };
}

async function saveStep(orgId, step, data) {
  const org = await Organization.findOne({ orgId });
  if (!org) throw Object.assign(new Error('Organisation not found'), { status: 404 });

  const updates = {};

  if (step === 2) {
    const { name, gstNumber, cin, pan, companyType, address, logo } = data;
    if (name) updates.name = name;
    if (gstNumber) updates.gstNumber = gstNumber;
    if (cin) updates.cin = cin;
    if (pan) updates.pan = pan;
    if (companyType) updates.companyType = companyType;
    if (address) updates.address = address;
    if (logo) updates['settings.branding.logoUrl'] = logo;
  }

  if (step === 3) {
    const Site = require('../models/Site.model');
    const { sites = [] } = data;
    for (const s of sites) {
      await Site.findOneAndUpdate(
        { orgId, siteCode: s.siteCode || `SITE-${Date.now()}` },
        { ...s, orgId },
        { upsert: true, new: true }
      );
    }
  }

  if (step === 4) {
    const { mode, bankAccount, razorpayxKeyId, razorpayxKeySecret } = data;
    updates['payoutConfig.mode'] = mode || 'nkaizen_managed';
    if (bankAccount) updates['payoutConfig.bankAccount'] = bankAccount;
    if (mode === 'own_razorpayx' && razorpayxKeyId && razorpayxKeySecret) {
      const { encryptString } = require('../utils/crypto');
      updates['payoutConfig.razorpayxKeyId'] = encryptString(razorpayxKeyId);
      updates['payoutConfig.razorpayxKeySecret'] = encryptString(razorpayxKeySecret);
    }
  }

  if (step === 5) {
    const { plan } = data;
    if (plan) updates['subscription.plan'] = plan;
    updates['subscription.status'] = 'trialing';
    updates['onboarding.status'] = 'active';
  }

  if (!org.onboarding.completedSteps.includes(step)) {
    updates['onboarding.completedSteps'] = [...org.onboarding.completedSteps, step];
  }
  updates['onboarding.currentStep'] = step < 5 ? step + 1 : 5;

  await Organization.updateOne({ orgId }, { $set: updates });
  return { step, saved: true };
}

async function generateResumeLink(orgId) {
  const org = await Organization.findOne({ orgId }).lean();
  if (!org) throw Object.assign(new Error('Organisation not found'), { status: 404 });

  const user = await User.findOne({ orgId, role: 'super_admin' }).lean();
  if (!user) throw Object.assign(new Error('Admin user not found'), { status: 404 });

  const token = jwt.sign({ orgId, step: org.onboarding.currentStep }, process.env.JWT_SECRET, { expiresIn: '24h' });
  const link = `${process.env.FRONTEND_URL || 'http://localhost:4200'}/register/resume?token=${token}`;

  try {
    await getMailer().sendMail({
      from: process.env.SMTP_USER,
      to: user.email,
      subject: 'NKAIZEN — Complete your registration',
      text: `Continue setting up your account:\n\n${link}\n\nThis link expires in 24 hours.`
    });
  } catch (e) {
    logger.warn('Resume link email failed:', e.message);
  }

  return { link };
}

module.exports = { createTenant, verifyEmail, saveStep, generateResumeLink };
```

- [ ] **Step 4: Run tests**

```bash
npx jest test/unit/onboardingService.test.js --no-coverage
```
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/onboardingService.js backend/test/unit/onboardingService.test.js
git commit -m "feat: add onboardingService with createTenant, verifyEmail, saveStep"
```

---

## Task 4: Public registration routes

**Files:**
- Modify: `backend/src/routes/public.routes.js`

- [ ] **Step 1: Add routes**

Open `backend/src/routes/public.routes.js`. Before `module.exports = router;`, add:

```js
const { createTenant, verifyEmail } = require('../services/onboardingService');

// POST /api/v1/public/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, mobile, companyName } = req.body;
    if (!name || !email || !password || !mobile || !companyName) {
      return res.status(400).json({ error: 'name, email, password, mobile, companyName are required' });
    }
    const result = await createTenant(name, email, password, mobile, companyName);
    res.status(201).json({ message: 'OTP sent to email', orgId: result.orgId });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// POST /api/v1/public/verify-email
router.post('/verify-email', async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'email and otp are required' });
    const { token, orgId } = await verifyEmail(email, otp);
    res.json({ token, orgId, nextStep: '/register/company' });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});
```

- [ ] **Step 2: Add mock entries**

Open `backend/src/middleware/mockData.js`. In the `POST`/`PUT` section (find the block that checks `req.method === 'POST'`), add:

```js
if (path === '/public/register') {
  return res.status(201).json({ message: 'OTP sent to email', orgId: 'mock-setup-org' });
}
if (path === '/public/verify-email') {
  return res.json({
    token: 'mock-setup-token',
    orgId: 'mock-setup-org',
    nextStep: '/register/company'
  });
}
```

- [ ] **Step 3: Test manually**

```bash
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2
curl -s -X POST http://localhost:3000/api/v1/public/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"t@t.com","password":"P@ss123","mobile":"9999","companyName":"TestCo"}' | grep orgId
kill %1
```
Expected: `"orgId":"mock-setup-org"`

- [ ] **Step 4: Commit**

```bash
git add backend/src/routes/public.routes.js backend/src/middleware/mockData.js
git commit -m "feat: add POST /public/register and /public/verify-email routes"
```

---

## Task 5: Onboarding step routes

**Files:**
- Create: `backend/src/routes/onboarding.routes.js`

- [ ] **Step 1: Create route file**

```js
// backend/src/routes/onboarding.routes.js
const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const { saveStep, generateResumeLink } = require('../services/onboardingService');
const Organization = require('../models/Organization.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/onboarding/state
router.get('/state', async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.orgId })
      .select('-payoutConfig.razorpayxKeySecret').lean();
    if (!org) return res.status(404).json({ error: 'Organisation not found' });
    res.json({ currentStep: org.onboarding.currentStep, completedSteps: org.onboarding.completedSteps, org });
  } catch (err) { next(err); }
});

// PATCH /api/v1/onboarding/step/2
// PATCH /api/v1/onboarding/step/3
// PATCH /api/v1/onboarding/step/4
// PATCH /api/v1/onboarding/step/5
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
```

- [ ] **Step 2: Add mock entries to mockData.js**

In the GET section of `mockData.js`, add:

```js
'/onboarding/state': {
  currentStep: 3,
  completedSteps: [1, 2],
  org: { orgId: 'mock-setup-org', name: 'MockCo', onboarding: { currentStep: 3, completedSteps: [1,2], status: 'setup' } }
},
```

In the PATCH section (add a `req.method === 'PATCH'` check if not present, or add alongside existing POST block):

```js
if (req.method === 'PATCH' && path.startsWith('/onboarding/step/')) {
  return res.json({ step: parseInt(path.split('/').pop()), saved: true });
}
```

- [ ] **Step 3: Mount in app.js**

In `backend/src/app.js`, after the `app.use(\`${API}/public\`, ...)` line, add:

```js
app.use(`${API}/onboarding`, require('./routes/onboarding.routes'));
```

- [ ] **Step 4: Test**

```bash
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2
curl -s http://localhost:3000/api/v1/onboarding/state \
  -H "Authorization: Bearer mock-token" | grep currentStep
kill %1
```
Expected: `"currentStep":3`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/onboarding.routes.js backend/src/app.js backend/src/middleware/mockData.js
git commit -m "feat: add onboarding step routes GET /state and PATCH /step/:step"
```

---

## Task 6: Admin companies routes

**Files:**
- Create: `backend/src/routes/admin.companies.routes.js`

- [ ] **Step 1: Create route file**

```js
// backend/src/routes/admin.companies.routes.js
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const Organization = require('../models/Organization.model');
const Employee = require('../models/Employee.model');
const Site = require('../models/Site.model');
const { generateResumeLink } = require('../services/onboardingService');

router.use(authenticate);
router.use(authorize('master', 'super_admin'));

// GET /api/v1/admin/companies
router.get('/', async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { gstNumber: { $regex: search, $options: 'i' } },
      { 'address.city': { $regex: search, $options: 'i' } }
    ];
    if (status) query['onboarding.status'] = status;

    const skip = (page - 1) * limit;
    const [orgs, total] = await Promise.all([
      Organization.find(query).select('-payoutConfig.razorpayxKeySecret').skip(skip).limit(+limit).lean(),
      Organization.countDocuments(query)
    ]);

    const orgIds = orgs.map(o => o.orgId);
    const [siteCounts, empCounts] = await Promise.all([
      Site.aggregate([{ $match: { orgId: { $in: orgIds } } }, { $group: { _id: '$orgId', count: { $sum: 1 } } }]),
      Employee.aggregate([{ $match: { orgId: { $in: orgIds }, status: 'active' } }, { $group: { _id: '$orgId', count: { $sum: 1 } } }])
    ]);

    const siteMap = Object.fromEntries(siteCounts.map(s => [s._id, s.count]));
    const empMap = Object.fromEntries(empCounts.map(e => [e._id, e.count]));

    const result = orgs.map(o => ({
      ...o,
      sitesCount: siteMap[o.orgId] || 0,
      employeesCount: empMap[o.orgId] || 0
    }));

    res.json({ companies: result, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/companies  (manual tenant creation)
router.post('/', async (req, res, next) => {
  try {
    const { name, email, gstNumber, address, companyType, plan } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' });

    const { createTenant } = require('../services/onboardingService');
    const tempPass = Math.random().toString(36).slice(2, 10) + 'A1!';
    const result = await createTenant(name, email, tempPass, req.body.mobile || '', name);

    await Organization.updateOne({ orgId: result.orgId }, {
      $set: {
        gstNumber, address, companyType,
        'subscription.plan': plan || 'basic',
        'onboarding.status': 'active',
        'onboarding.completedSteps': [1,2,3,4,5],
        'onboarding.currentStep': 5
      }
    });

    res.status(201).json({ orgId: result.orgId, tempPassword: tempPass });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// GET /api/v1/admin/companies/:orgId
router.get('/:orgId', async (req, res, next) => {
  try {
    const org = await Organization.findOne({ orgId: req.params.orgId })
      .select('-payoutConfig.razorpayxKeySecret').lean();
    if (!org) return res.status(404).json({ error: 'Company not found' });

    const [sites, employeesCount] = await Promise.all([
      Site.find({ orgId: req.params.orgId }).lean(),
      Employee.countDocuments({ orgId: req.params.orgId, status: 'active' })
    ]);

    res.json({ company: { ...org, sites, employeesCount } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/admin/companies/:orgId
router.patch('/:orgId', async (req, res, next) => {
  try {
    const forbidden = ['orgId', 'payoutConfig.razorpayxKeySecret'];
    const update = { $set: {} };
    for (const [k, v] of Object.entries(req.body)) {
      if (!forbidden.includes(k)) update.$set[k] = v;
    }
    await Organization.updateOne({ orgId: req.params.orgId }, update);
    res.json({ updated: true });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/companies/:orgId/resume-link
router.post('/:orgId/resume-link', async (req, res, next) => {
  try {
    const result = await generateResumeLink(req.params.orgId);
    res.json(result);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

module.exports = router;
```

- [ ] **Step 2: Add mock entries to mockData.js**

In the GET section:

```js
'/admin/companies': {
  companies: [
    { orgId: 'ORG-001', name: 'SecureGuard Pvt Ltd', companyType: 'pvt_ltd', sitesCount: 12, employeesCount: 340, subscription: { plan: 'premium', status: 'active' }, payoutConfig: { mode: 'own_razorpayx' }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } },
    { orgId: 'ORG-002', name: 'CleanCo Facility', companyType: 'llp', sitesCount: 5, employeesCount: 89, subscription: { plan: 'basic', status: 'trialing' }, payoutConfig: { mode: 'nkaizen_managed' }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } },
    { orgId: 'ORG-003', name: 'TechDesk Solutions', companyType: 'pvt_ltd', sitesCount: 2, employeesCount: 18, subscription: { plan: 'free', status: 'trialing' }, payoutConfig: { mode: 'nkaizen_managed' }, onboarding: { status: 'setup', currentStep: 3, completedSteps: [1,2] } }
  ],
  total: 3, page: 1, pages: 1
},
'/admin/companies/ORG-001': {
  company: { orgId: 'ORG-001', name: 'SecureGuard Pvt Ltd', gstNumber: '27AABCS1234B1Z5', companyType: 'pvt_ltd', address: { city: 'Mumbai', state: 'Maharashtra' }, sitesCount: 12, employeesCount: 340, sites: [], subscription: { plan: 'premium', status: 'active' }, payoutConfig: { mode: 'own_razorpayx', bankAccount: { bankName: 'HDFC', ifscCode: 'HDFC0001234', accountHolderName: 'SecureGuard Pvt Ltd' } }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } }
},
```

- [ ] **Step 3: Mount in app.js**

After the `app.use(\`${API}/onboarding\`, ...)` line:

```js
app.use(`${API}/admin/companies`, require('./routes/admin.companies.routes'));
```

- [ ] **Step 4: Test**

```bash
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2
curl -s http://localhost:3000/api/v1/admin/companies \
  -H "Authorization: Bearer mock-token" | grep SecureGuard
kill %1
```
Expected: `"SecureGuard Pvt Ltd"`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/admin.companies.routes.js backend/src/app.js backend/src/middleware/mockData.js
git commit -m "feat: add admin company management routes (list, create, profile, resume-link)"
```

---

## Task 7: RazorpayX disbursement service

**Files:**
- Create: `backend/src/services/razorpayxService.js`

- [ ] **Step 1: Write failing unit tests**

```js
// backend/test/unit/razorpayxService.test.js
jest.mock('razorpay');
jest.mock('../../src/models/Employee.model');

const Razorpay = require('razorpay');
const Employee = require('../../src/models/Employee.model');

process.env.RAZORPAYX_KEY_ID = 'rzp_test_key';
process.env.RAZORPAYX_KEY_SECRET = 'test_secret';
process.env.ENCRYPTION_KEY = 'a'.repeat(64);

const { getClient, createPayout, verifyWebhookSignature } = require('../../src/services/razorpayxService');

describe('razorpayxService', () => {
  describe('getClient', () => {
    it('returns Razorpay instance with env keys for nkaizen_managed mode', () => {
      const mockRazorpay = {};
      Razorpay.mockImplementation(() => mockRazorpay);
      const client = getClient({ payoutConfig: { mode: 'nkaizen_managed' } });
      expect(Razorpay).toHaveBeenCalledWith({ key_id: 'rzp_test_key', key_secret: 'test_secret' });
      expect(client).toBe(mockRazorpay);
    });
  });

  describe('verifyWebhookSignature', () => {
    it('throws on invalid signature', () => {
      process.env.RAZORPAYX_WEBHOOK_SECRET = 'webhook_secret';
      expect(() => verifyWebhookSignature('body', 'bad_sig')).toThrow();
    });
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npx jest test/unit/razorpayxService.test.js --no-coverage
```
Expected: `Cannot find module '../../src/services/razorpayxService'`

- [ ] **Step 3: Implement**

```js
// backend/src/services/razorpayxService.js
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { decryptString } = require('../utils/crypto');
const Employee = require('../models/Employee.model');
const logger = require('../utils/logger');

function getClient(org) {
  let keyId, keySecret;
  if (org.payoutConfig && org.payoutConfig.mode === 'own_razorpayx') {
    keyId = decryptString(org.payoutConfig.razorpayxKeyId);
    keySecret = decryptString(org.payoutConfig.razorpayxKeySecret);
  } else {
    keyId = process.env.RAZORPAYX_KEY_ID;
    keySecret = process.env.RAZORPAYX_KEY_SECRET;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

async function ensureFundAccount(client, employee) {
  if (employee.razorpayFundAccountId) return employee.razorpayFundAccountId;

  const contact = await client.contacts.create({
    name: employee.name,
    email: employee.email || `${employee.empCode}@nkaizen.internal`,
    contact: employee.phone,
    type: 'employee',
    reference_id: employee.empCode
  });

  const fundAccount = await client.fundAccounts.create({
    contact_id: contact.id,
    account_type: 'bank_account',
    bank_account: {
      name: employee.name,
      ifsc: employee.bankDetails.ifscCode,
      account_number: employee.bankDetails.accountNumber
    }
  });

  await Employee.updateOne({ _id: employee._id }, { razorpayFundAccountId: fundAccount.id });
  return fundAccount.id;
}

async function createPayout(client, fundAccountId, amountPaise, narration) {
  const payout = await client.payouts.create({
    account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER,
    fund_account_id: fundAccountId,
    amount: amountPaise,
    currency: 'INR',
    mode: 'IMPS',
    purpose: 'salary',
    queue_if_low_balance: true,
    narration
  });
  return { payoutId: payout.id, status: payout.status };
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAYX_WEBHOOK_SECRET;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (expected !== signature) throw new Error('Invalid webhook signature');
}

module.exports = { getClient, ensureFundAccount, createPayout, verifyWebhookSignature };
```

- [ ] **Step 4: Run tests**

```bash
npx jest test/unit/razorpayxService.test.js --no-coverage
```
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/razorpayxService.js backend/test/unit/razorpayxService.test.js
git commit -m "feat: add RazorpayX service for instant salary disbursement"
```

---

## Task 8: Payroll disburse route

**Files:**
- Modify: `backend/src/routes/payroll.routes.js`

- [ ] **Step 1: Add disburse endpoints inside `createPayrollRouter`**

In `backend/src/routes/payroll.routes.js`, inside the `createPayrollRouter` function, before the closing `return router;`, add:

```js
  // POST /api/v1/payroll/disburse
  router.post('/disburse', authorize('super_admin', 'finance_mgr', 'group_finance'), async (req, res, next) => {
    try {
      const { payrollRunId } = req.body;
      if (!payrollRunId) return res.status(400).json({ error: 'payrollRunId is required' });

      const Organization = require('../models/Organization.model');
      const Employee = require('../models/Employee.model');
      const razorpayxService = require('../services/razorpayxService');

      const org = await Organization.findOne({ orgId: req.orgId }).lean();
      if (!org) return res.status(404).json({ error: 'Organisation not found' });
      if (!org.payoutConfig || !org.payoutConfig.bankAccount) {
        return res.status(400).json({ error: 'Payout not configured. Complete Step 4 of onboarding first.' });
      }

      const records = await PayrollRegister.findAll({
        where: { orgId: req.orgId, payrollRunId, status: 'approved' }
      });
      if (!records.length) return res.status(404).json({ error: 'No approved payroll records found for this run' });

      const client = razorpayxService.getClient(org);
      const results = { total: records.length, processing: 0, failed: [] };

      const BATCH = 5;
      for (let i = 0; i < records.length; i += BATCH) {
        const batch = records.slice(i, i + BATCH);
        await Promise.all(batch.map(async (record) => {
          try {
            const employee = await Employee.findById(record.employeeId);
            if (!employee || !employee.bankDetails || !employee.bankDetails.accountNumber) {
              results.failed.push({ empCode: record.empCode, reason: 'Missing bank details' });
              return;
            }
            const fundAccountId = await razorpayxService.ensureFundAccount(client, employee);
            const narration = `${record.empCode} ${record.payrollMonth}`.slice(0, 30);
            const { payoutId } = await razorpayxService.createPayout(client, fundAccountId, Math.round(record.netPay * 100), narration);
            await PayrollRegister.update(
              { disbursementStatus: 'processing', razorpayPayoutId: payoutId },
              { where: { id: record.id } }
            );
            results.processing++;
          } catch (e) {
            results.failed.push({ empCode: record.empCode, reason: e.message });
          }
        }));
      }

      res.json(results);
    } catch (err) { next(err); }
  });

  // POST /api/v1/payroll/disburse/webhook  (raw body needed — mount separately in app.js)
  router.post('/disburse/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
    try {
      const razorpayxService = require('../services/razorpayxService');
      const sig = req.headers['x-razorpay-signature'];
      razorpayxService.verifyWebhookSignature(req.body.toString(), sig);

      const event = JSON.parse(req.body.toString());
      const payoutId = event.payload && event.payload.payout && event.payload.payout.entity && event.payload.payout.entity.id;
      if (payoutId) {
        const status = event.event.includes('failed') ? 'failed' : 'paid';
        await PayrollRegister.update({ disbursementStatus: status }, { where: { razorpayPayoutId: payoutId } });
      }
      res.json({ received: true });
    } catch (err) {
      if (err.message === 'Invalid webhook signature') return res.status(400).json({ error: err.message });
      next(err);
    }
  });
```

- [ ] **Step 2: Add mock entry to mockData.js**

In POST section of mockData.js:

```js
if (path === '/payroll/disburse') {
  return res.json({ total: 5, processing: 5, failed: [] });
}
```

- [ ] **Step 3: Test**

```bash
LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2
curl -s -X POST http://localhost:3000/api/v1/payroll/disburse \
  -H "Authorization: Bearer mock-token" \
  -H "Content-Type: application/json" \
  -d '{"payrollRunId":"run-001"}' | grep processing
kill %1
```
Expected: `"processing":5`

- [ ] **Step 4: Commit**

```bash
git add backend/src/routes/payroll.routes.js backend/src/middleware/mockData.js
git commit -m "feat: add POST /payroll/disburse and webhook for RazorpayX instant payout"
```

---

## Task 9: Frontend — onboarding module

**Files:**
- Create: `frontend/src/app/features/onboarding/onboarding.module.ts`
- Create: `frontend/src/app/features/onboarding/onboarding-routing.module.ts`
- Create: `frontend/src/app/core/services/onboarding.service.ts`
- Create: `frontend/src/app/core/guards/setup.guard.ts`
- Modify: `frontend/src/app/app-routing.module.ts`

- [ ] **Step 1: Create onboarding service**

```ts
// frontend/src/app/core/services/onboarding.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OnboardingService {
  constructor(private api: ApiService) {}

  register(payload: { name: string; email: string; password: string; mobile: string; companyName: string }): Observable<{ orgId: string }> {
    return this.api.post('/public/register', payload);
  }

  verifyEmail(email: string, otp: string): Observable<{ token: string; orgId: string }> {
    return this.api.post('/public/verify-email', { email, otp });
  }

  getState(): Observable<{ currentStep: number; completedSteps: number[]; org: any }> {
    return this.api.get('/onboarding/state');
  }

  saveStep(step: number, data: any): Observable<{ step: number; saved: boolean }> {
    return this.api.patch(`/onboarding/step/${step}`, data);
  }
}
```

- [ ] **Step 2: Create setup guard**

```ts
// frontend/src/app/core/guards/setup.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SetupGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(): boolean {
    if (!this.auth.isAuthenticated) {
      this.router.navigate(['/register/account']);
      return false;
    }
    return true;
  }
}
```

- [ ] **Step 3: Create routing module**

```ts
// frontend/src/app/features/onboarding/onboarding-routing.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OnboardingWizardComponent } from './onboarding-wizard.component';
import { Step1AccountComponent } from './steps/step1-account.component';
import { Step2CompanyComponent } from './steps/step2-company.component';
import { Step3SitesComponent } from './steps/step3-sites.component';
import { Step4BankComponent } from './steps/step4-bank.component';
import { Step5PlanComponent } from './steps/step5-plan.component';

const routes: Routes = [
  {
    path: '', component: OnboardingWizardComponent,
    children: [
      { path: '', redirectTo: 'account', pathMatch: 'full' },
      { path: 'account', component: Step1AccountComponent },
      { path: 'company', component: Step2CompanyComponent },
      { path: 'sites', component: Step3SitesComponent },
      { path: 'bank', component: Step4BankComponent },
      { path: 'plan', component: Step5PlanComponent }
    ]
  }
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class OnboardingRoutingModule {}
```

- [ ] **Step 4: Create module file**

```ts
// frontend/src/app/features/onboarding/onboarding.module.ts
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { OnboardingRoutingModule } from './onboarding-routing.module';
import { OnboardingWizardComponent } from './onboarding-wizard.component';
import { Step1AccountComponent } from './steps/step1-account.component';
import { Step2CompanyComponent } from './steps/step2-company.component';
import { Step3SitesComponent } from './steps/step3-sites.component';
import { Step4BankComponent } from './steps/step4-bank.component';
import { Step5PlanComponent } from './steps/step5-plan.component';

@NgModule({
  declarations: [OnboardingWizardComponent, Step1AccountComponent, Step2CompanyComponent, Step3SitesComponent, Step4BankComponent, Step5PlanComponent],
  imports: [CommonModule, ReactiveFormsModule, OnboardingRoutingModule]
})
export class OnboardingModule {}
```

- [ ] **Step 5: Add route to app-routing.module.ts**

In `app-routing.module.ts`, after the login route, add:

```ts
{
  path: 'register',
  loadChildren: () => import('./features/onboarding/onboarding.module').then(m => m.OnboardingModule)
},
{
  path: 'admin/companies',
  loadChildren: () => import('./features/admin/companies/companies.module').then(m => m.CompaniesModule),
  canActivate: [AuthGuard, RoleGuard],
  data: { roles: ['master', 'super_admin'] }
},
```

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/onboarding/ frontend/src/app/core/services/onboarding.service.ts frontend/src/app/core/guards/setup.guard.ts frontend/src/app/app-routing.module.ts
git commit -m "feat: scaffold onboarding module, service, setup guard, and routing"
```

---

## Task 10: Wizard shell + Step 1

**Files:**
- Create: `frontend/src/app/features/onboarding/onboarding-wizard.component.ts`
- Create: `frontend/src/app/features/onboarding/steps/step1-account.component.ts`

- [ ] **Step 1: Create wizard shell**

```ts
// frontend/src/app/features/onboarding/onboarding-wizard.component.ts
import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-onboarding-wizard',
  template: `
    <div style="min-height:100vh;background:#f8fafc;display:flex;flex-direction:column;align-items:center;padding:32px 16px">
      <div style="width:100%;max-width:640px">
        <div style="text-align:center;margin-bottom:24px">
          <div style="font-size:22px;font-weight:800;color:#1e5fa8">NKAIZEN</div>
          <div style="font-size:13px;color:#6b7280;margin-top:2px">Company Setup</div>
        </div>

        <!-- Step bar -->
        <div style="display:flex;align-items:center;margin-bottom:28px">
          <ng-container *ngFor="let s of steps; let i = index">
            <div style="display:flex;align-items:center;gap:6px;flex:1">
              <div [style]="'width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;background:' + (isComplete(s.n) ? '#059669' : isCurrent(s.n) ? '#1e5fa8' : '#e5e7eb') + ';color:' + (isComplete(s.n) || isCurrent(s.n) ? '#fff' : '#9ca3af')">
                {{ isComplete(s.n) ? '✓' : s.n }}
              </div>
              <span [style]="'font-size:12px;font-weight:' + (isCurrent(s.n) ? '600' : '400') + ';color:' + (isCurrent(s.n) ? '#1e5fa8' : isComplete(s.n) ? '#059669' : '#9ca3af')">{{s.label}}</span>
            </div>
            <div *ngIf="i < steps.length - 1" style="height:2px;flex:0.3;background:#e5e7eb;margin:0 4px"></div>
          </ng-container>
        </div>

        <!-- Step content -->
        <div style="background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.1);padding:28px">
          <router-outlet></router-outlet>
        </div>
      </div>
    </div>
  `
})
export class OnboardingWizardComponent {
  steps = [
    { n: 1, label: 'Account' }, { n: 2, label: 'Company' },
    { n: 3, label: 'Sites' }, { n: 4, label: 'Bank & Payout' }, { n: 5, label: 'Plan' }
  ];
  currentStep = 1;
  completedSteps: number[] = [];

  constructor(private router: Router) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      const url = this.router.url;
      if (url.includes('/company')) this.currentStep = 2;
      else if (url.includes('/sites')) this.currentStep = 3;
      else if (url.includes('/bank')) this.currentStep = 4;
      else if (url.includes('/plan')) this.currentStep = 5;
      else this.currentStep = 1;
    });
  }

  isComplete(n: number) { return this.completedSteps.includes(n); }
  isCurrent(n: number) { return this.currentStep === n; }
}
```

- [ ] **Step 2: Create Step 1**

```ts
// frontend/src/app/features/onboarding/steps/step1-account.component.ts
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step1-account',
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Create your admin account</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">You'll use this to manage your company on NKAIZEN</div>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Full Name *</label>
          <input formControlName="name" placeholder="Your name" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Work Email *</label>
          <input formControlName="email" type="email" placeholder="you@company.com" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Mobile Number *</label>
          <input formControlName="mobile" placeholder="+91 98765 43210" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Password *</label>
          <input formControlName="password" type="password" placeholder="Min. 8 characters" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
      </div>
      <div style="margin-bottom:16px">
        <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Name *</label>
        <input formControlName="companyName" placeholder="SecureGuard Pvt Ltd" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
      </div>

      <div *ngIf="otpSent" style="margin-bottom:16px">
        <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Enter OTP *</label>
        <input formControlName="otp" placeholder="6-digit code from your email" style="width:100%;box-sizing:border-box;border:1px solid #1e5fa8;border-radius:6px;padding:8px 10px;font-size:13px">
        <div style="font-size:11px;color:#6b7280;margin-top:4px">Check your email for the verification code</div>
      </div>

      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>

      <div style="display:flex;justify-content:flex-end">
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:10px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">
          {{ loading ? 'Please wait...' : otpSent ? 'Verify & Continue →' : 'Send OTP →' }}
        </button>
      </div>
    </form>
  `
})
export class Step1AccountComponent {
  form: FormGroup;
  otpSent = false;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      mobile: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      companyName: ['', Validators.required],
      otp: ['']
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';

    if (!this.otpSent) {
      const { name, email, password, mobile, companyName } = this.form.value;
      this.svc.register({ name, email, password, mobile, companyName }).subscribe({
        next: () => { this.otpSent = true; this.loading = false; },
        error: (e) => { this.error = e.error?.error || 'Registration failed'; this.loading = false; }
      });
    } else {
      const { email, otp } = this.form.value;
      this.svc.verifyEmail(email, otp).subscribe({
        next: (res) => {
          localStorage.setItem('token', res.token);
          this.router.navigate(['/register/company']);
        },
        error: (e) => { this.error = e.error?.error || 'Invalid OTP'; this.loading = false; }
      });
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/features/onboarding/
git commit -m "feat: add wizard shell and step 1 account form with OTP flow"
```

---

## Task 11: Steps 2–5

**Files:**
- Create: `frontend/src/app/features/onboarding/steps/step2-company.component.ts`
- Create: `frontend/src/app/features/onboarding/steps/step3-sites.component.ts`
- Create: `frontend/src/app/features/onboarding/steps/step4-bank.component.ts`
- Create: `frontend/src/app/features/onboarding/steps/step5-plan.component.ts`

- [ ] **Step 1: Create Step 2 — Company details**

```ts
// frontend/src/app/features/onboarding/steps/step2-company.component.ts
import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step2-company',
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Company details</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">You can update these anytime in Settings</div>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Name *</label>
          <input formControlName="name" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Type</label>
          <select formControlName="companyType" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
            <option value="">Select type</option>
            <option value="pvt_ltd">Private Limited</option>
            <option value="llp">LLP</option>
            <option value="proprietorship">Proprietorship</option>
            <option value="partnership">Partnership</option>
            <option value="public_ltd">Public Limited</option>
          </select></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">GST Number</label>
          <input formControlName="gstNumber" placeholder="27AABCS1234B1Z5" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">CIN</label>
          <input formControlName="cin" placeholder="U74999MH2020PTC123456" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">PAN</label>
          <input formControlName="pan" placeholder="AABCS1234B" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">City</label>
          <input formControlName="city" placeholder="Mumbai" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">State</label>
          <input formControlName="state" placeholder="Maharashtra" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
      </div>
      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
      <div style="display:flex;justify-content:space-between">
        <button type="button" (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
      </div>
    </form>
  `
})
export class Step2CompanyComponent {
  form: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({ name: [''], companyType: [''], gstNumber: [''], cin: [''], pan: [''], city: [''], state: [''] });
  }

  back() { this.router.navigate(['/register/account']); }

  submit() {
    this.loading = true;
    const { city, state, ...rest } = this.form.value;
    this.svc.saveStep(2, { ...rest, address: { city, state } }).subscribe({
      next: () => this.router.navigate(['/register/sites']),
      error: (e) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
```

- [ ] **Step 2: Create Step 3 — Sites with slide-over**

```ts
// frontend/src/app/features/onboarding/steps/step3-sites.component.ts
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step3-sites',
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Project Sites</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:16px">Add the sites where your staff are deployed. You can add more anytime later.</div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div style="font-size:13px;font-weight:600">Sites added ({{sites.length}})</div>
      <button type="button" (click)="openSlideOver()" style="background:#1e5fa8;color:#fff;border:none;padding:7px 16px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer">+ Add Site</button>
    </div>

    <div *ngFor="let s of sites; let i = index" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:start">
      <div>
        <div style="font-weight:700;font-size:13px">{{s.siteName}}</div>
        <div style="font-size:12px;color:#6b7280;margin-top:2px">{{s.sector}} · {{s.division}} · {{s.city}}, {{s.state}}</div>
        <div *ngIf="s.clientName" style="font-size:12px;color:#6b7280">Client: {{s.clientName}}</div>
      </div>
      <div style="display:flex;gap:10px">
        <span (click)="editSite(i)" style="color:#1e5fa8;cursor:pointer;font-size:12px">Edit</span>
        <span (click)="removeSite(i)" style="color:#dc2626;cursor:pointer;font-size:12px">Remove</span>
      </div>
    </div>

    <!-- Slide-over overlay -->
    <div *ngIf="slideOverOpen" style="position:fixed;inset:0;background:rgba(0,0,0,0.3);z-index:100;display:flex;justify-content:flex-end">
      <div style="width:400px;background:#fff;height:100%;padding:24px;overflow-y:auto;box-shadow:-4px 0 24px rgba(0,0,0,0.15)">
        <div style="font-size:15px;font-weight:700;margin-bottom:16px">{{editIndex !== null ? 'Edit Site' : 'Add New Site'}}</div>
        <form [formGroup]="siteForm" (ngSubmit)="saveSite()">
          <div style="margin-bottom:12px"><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Site Name *</label>
            <input formControlName="siteName" placeholder="e.g. Andheri West Gate" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Type *</label>
              <select formControlName="sector" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
                <option value="Security">Security</option><option value="Facility">Facility</option>
                <option value="IT">IT</option><option value="Transport">Transport</option>
              </select></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Division *</label>
              <select formControlName="division" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
                <option value="NonIT">NonIT</option><option value="IT">IT</option>
              </select></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">City *</label>
              <input formControlName="city" placeholder="Mumbai" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">State *</label>
              <input formControlName="state" placeholder="Maharashtra" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          </div>
          <details style="margin-bottom:16px">
            <summary style="font-size:12px;color:#1e5fa8;cursor:pointer;margin-bottom:8px">+ Advanced details (optional)</summary>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">
              <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Client Name</label>
                <input formControlName="clientName" placeholder="Oberoi Realty" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
              <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Sanctioned Strength</label>
                <input formControlName="sanctionedStrength" type="number" placeholder="24" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
              <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Pincode</label>
                <input formControlName="pincode" placeholder="400053" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
            </div>
          </details>
          <div style="display:flex;gap:8px">
            <button type="submit" style="flex:1;padding:9px;background:#1e5fa8;color:#fff;border:none;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer">Save Site</button>
            <button type="button" (click)="closeSlideOver()" style="padding:9px 16px;background:#fff;color:#374151;border:1px solid #d1d5db;border-radius:6px;font-size:13px;cursor:pointer">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
    <div style="font-size:11px;color:#6b7280;margin-bottom:16px">Add at least 1 site to continue.</div>
    <div style="display:flex;justify-content:space-between">
      <button (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
      <button (click)="submit()" [disabled]="loading || sites.length === 0" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
    </div>
  `
})
export class Step3SitesComponent {
  sites: any[] = [];
  slideOverOpen = false;
  editIndex: number | null = null;
  siteForm: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.siteForm = this.fb.group({
      siteName: ['', Validators.required], sector: ['Security'], division: ['NonIT'],
      city: ['', Validators.required], state: ['', Validators.required],
      clientName: [''], sanctionedStrength: [null], pincode: ['']
    });
  }

  openSlideOver(index: number | null = null) {
    this.editIndex = index;
    if (index !== null) this.siteForm.patchValue(this.sites[index]);
    else this.siteForm.reset({ sector: 'Security', division: 'NonIT' });
    this.slideOverOpen = true;
  }

  editSite(i: number) { this.openSlideOver(i); }

  closeSlideOver() { this.slideOverOpen = false; this.editIndex = null; }

  saveSite() {
    if (this.siteForm.invalid) return;
    const site = { ...this.siteForm.value, siteCode: `SITE-${Date.now()}` };
    if (this.editIndex !== null) this.sites[this.editIndex] = site;
    else this.sites.push(site);
    this.closeSlideOver();
  }

  removeSite(i: number) { this.sites.splice(i, 1); }
  back() { this.router.navigate(['/register/company']); }

  submit() {
    if (!this.sites.length) { this.error = 'Add at least one site'; return; }
    this.loading = true;
    this.svc.saveStep(3, { sites: this.sites }).subscribe({
      next: () => this.router.navigate(['/register/bank']),
      error: (e) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
```

- [ ] **Step 3: Create Step 4 — Bank & Payout**

```ts
// frontend/src/app/features/onboarding/steps/step4-bank.component.ts
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step4-bank',
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Bank & Payout Setup</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">How should salaries be disbursed? You can change this later in Settings → Payout.</div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px">
      <div (click)="mode='own_razorpayx'" [style]="'border-radius:10px;padding:16px;cursor:pointer;border:' + (mode==='own_razorpayx' ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#fff') + ';position:relative'">
        <div *ngIf="mode==='own_razorpayx'" style="position:absolute;top:-10px;left:12px;background:#1e5fa8;color:#fff;font-size:10px;font-weight:700;padding:2px 10px;border-radius:10px">RECOMMENDED</div>
        <div style="font-weight:700;font-size:13px;color:#1e5fa8;margin-bottom:8px">Use Your Own RazorpayX</div>
        <ul style="font-size:12px;color:#374151;padding-left:16px;margin:0;line-height:1.9">
          <li>You control funds directly</li><li>Money goes straight to employees</li>
          <li>Requires RazorpayX Business account</li>
        </ul>
      </div>
      <div (click)="mode='nkaizen_managed'" [style]="'border-radius:10px;padding:16px;cursor:pointer;border:' + (mode==='nkaizen_managed' ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#f9fafb')">
        <div style="font-weight:700;font-size:13px;color:#374151;margin-bottom:8px">NKAIZEN Managed Payout</div>
        <ul style="font-size:12px;color:#374151;padding-left:16px;margin:0;line-height:1.9">
          <li>NKAIZEN handles disbursement</li><li>No RazorpayX account needed</li>
          <li>Best for digital payroll beginners</li>
        </ul>
      </div>
    </div>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <div *ngIf="mode==='own_razorpayx'" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:600;color:#111;margin-bottom:10px">RazorpayX API Keys</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Key ID *</label>
            <input formControlName="razorpayxKeyId" placeholder="rzp_live_..." style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Key Secret *</label>
            <input formControlName="razorpayxKeySecret" type="password" placeholder="Your secret key" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        </div>
      </div>

      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:600;color:#111;margin-bottom:10px">Company Bank Account</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Account Holder Name</label>
            <input formControlName="accountHolderName" placeholder="SecureGuard Pvt Ltd" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Account Number</label>
            <input formControlName="accountNumber" placeholder="000123456789" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">IFSC Code</label>
            <input formControlName="ifscCode" placeholder="HDFC0001234" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Bank Name</label>
            <input formControlName="bankName" placeholder="HDFC Bank" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        </div>
      </div>

      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
      <div style="display:flex;justify-content:space-between">
        <button type="button" (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
      </div>
    </form>
  `
})
export class Step4BankComponent {
  mode = 'own_razorpayx';
  form: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({
      razorpayxKeyId: [''], razorpayxKeySecret: [''],
      accountHolderName: [''], accountNumber: [''], ifscCode: [''], bankName: ['']
    });
  }

  back() { this.router.navigate(['/register/sites']); }

  submit() {
    this.loading = true;
    const v = this.form.value;
    const payload: any = {
      mode: this.mode,
      bankAccount: { accountHolderName: v.accountHolderName, accountNumber: v.accountNumber, ifscCode: v.ifscCode, bankName: v.bankName }
    };
    if (this.mode === 'own_razorpayx') {
      payload.razorpayxKeyId = v.razorpayxKeyId;
      payload.razorpayxKeySecret = v.razorpayxKeySecret;
    }
    this.svc.saveStep(4, payload).subscribe({
      next: () => this.router.navigate(['/register/plan']),
      error: (e) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
```

- [ ] **Step 4: Create Step 5 — Plan**

```ts
// frontend/src/app/features/onboarding/steps/step5-plan.component.ts
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step5-plan',
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Choose your plan</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">Start free. Upgrade anytime.</div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:24px">
      <div *ngFor="let p of plans" (click)="selected=p.key" [style]="'border-radius:10px;padding:14px;cursor:pointer;text-align:center;border:' + (selected===p.key ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#fff')">
        <div style="font-weight:700;font-size:14px;color:#111;margin-bottom:4px">{{p.name}}</div>
        <div style="font-size:18px;font-weight:800;color:#1e5fa8;margin-bottom:4px">{{p.price}}</div>
        <div style="font-size:11px;color:#6b7280">{{p.seats}}</div>
      </div>
    </div>

    <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
    <div style="display:flex;justify-content:space-between">
      <button (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
      <button (click)="submit()" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">
        {{ loading ? 'Setting up...' : 'Complete Setup →' }}
      </button>
    </div>
  `
})
export class Step5PlanComponent {
  plans = [
    { key: 'free', name: 'Free', price: '₹0/mo', seats: 'Up to 10 employees' },
    { key: 'basic', name: 'Basic', price: '₹2,999/mo', seats: 'Up to 100 employees' },
    { key: 'premium', name: 'Premium', price: '₹7,999/mo', seats: 'Unlimited employees' }
  ];
  selected = 'free';
  loading = false;
  error = '';

  constructor(private svc: OnboardingService, private router: Router) {}
  back() { this.router.navigate(['/register/bank']); }

  submit() {
    this.loading = true;
    this.svc.saveStep(5, { plan: this.selected }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.error || 'Setup failed'; this.loading = false; }
    });
  }
}
```

- [ ] **Step 5: Build check**

```bash
cd "main-project/frontend" && npx ng build --configuration development 2>&1 | tail -10
```
Expected: `Build at: ... - Hash: ...` with no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/onboarding/steps/
git commit -m "feat: add wizard steps 2-5 (company, sites slide-over, bank/payout, plan)"
```

---

## Task 12: Admin companies frontend

**Files:**
- Create: `frontend/src/app/features/admin/companies/companies.module.ts`
- Create: `frontend/src/app/features/admin/companies/companies-routing.module.ts`
- Create: `frontend/src/app/features/admin/companies/company-list.component.ts`
- Create: `frontend/src/app/features/admin/companies/company-profile.component.ts`

- [ ] **Step 1: Create admin companies service method in api**

Add to `frontend/src/app/core/services/onboarding.service.ts` (or create a separate `admin.service.ts`):

```ts
// Add to onboarding.service.ts or create frontend/src/app/core/services/admin.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private api: ApiService) {}

  getCompanies(params?: { search?: string; status?: string; page?: number }): Observable<any> {
    return this.api.get('/admin/companies', params);
  }

  getCompany(orgId: string): Observable<any> {
    return this.api.get(`/admin/companies/${orgId}`);
  }

  updateCompany(orgId: string, data: any): Observable<any> {
    return this.api.patch(`/admin/companies/${orgId}`, data);
  }

  sendResumeLink(orgId: string): Observable<any> {
    return this.api.post(`/admin/companies/${orgId}/resume-link`, {});
  }
}
```

Save as: `frontend/src/app/core/services/admin.service.ts`

- [ ] **Step 2: Create company list component**

```ts
// frontend/src/app/features/admin/companies/company-list.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-company-list',
  template: `
    <div style="padding:24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
        <div>
          <div style="font-size:20px;font-weight:800;color:#111">Companies</div>
          <div style="font-size:13px;color:#6b7280">{{total}} registered tenants</div>
        </div>
        <button style="background:#1e5fa8;color:#fff;border:none;padding:9px 18px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">+ Add Company</button>
      </div>

      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden">
        <div style="padding:12px 16px;border-bottom:1px solid #e5e7eb;display:flex;gap:10px">
          <input [(ngModel)]="search" (input)="load()" placeholder="🔍 Search name, GST, city..."
            style="flex:1;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
          <select [(ngModel)]="statusFilter" (change)="load()"
            style="border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px;width:130px">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="setup">Setup</option>
          </select>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#f9fafb">
              <th style="padding:10px 14px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Company</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Sites</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Employees</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Plan</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Payout</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Status</th>
              <th style="padding:10px 8px;border-bottom:1px solid #e5e7eb"></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of companies" (click)="open(c.orgId)"
              style="border-bottom:1px solid #f3f4f6;cursor:pointer"
              onmouseover="this.style.background='#f9fafb'" onmouseout="this.style.background=''">
              <td style="padding:10px 14px">
                <div style="font-weight:700">{{c.name}}</div>
                <div style="font-size:11px;color:#9ca3af">{{c.orgId}} · {{c.companyType}}</div>
              </td>
              <td style="padding:10px 8px">{{c.sitesCount}}</td>
              <td style="padding:10px 8px">{{c.employeesCount}}</td>
              <td style="padding:10px 8px">
                <span [style]="'padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;background:' + planBg(c.subscription?.plan) + ';color:' + planColor(c.subscription?.plan)">
                  {{c.subscription?.plan || 'free'}}
                </span>
              </td>
              <td style="padding:10px 8px">
                <span [style]="'font-size:11px;color:' + (c.payoutConfig?.mode === 'own_razorpayx' ? '#059669' : c.payoutConfig?.bankAccount?.accountNumber ? '#6b7280' : '#d97706')">
                  {{ c.payoutConfig?.mode === 'own_razorpayx' ? '● Own RazorpayX' : c.payoutConfig?.bankAccount?.accountNumber ? '— NKAIZEN managed' : '⚠ Not linked' }}
                </span>
              </td>
              <td style="padding:10px 8px">
                <span [style]="'padding:2px 8px;border-radius:10px;font-size:11px;background:' + statusBg(c.onboarding?.status) + ';color:' + statusColor(c.onboarding?.status)">
                  {{ c.onboarding?.status === 'setup' ? 'Setup (step ' + c.onboarding?.currentStep + ')' : c.subscription?.status || 'active' }}
                </span>
              </td>
              <td style="padding:10px 8px;color:#1e5fa8;font-size:12px">View →</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class CompanyListComponent implements OnInit {
  companies: any[] = [];
  total = 0;
  search = '';
  statusFilter = '';

  constructor(private svc: AdminService, private router: Router) {}
  ngOnInit() { this.load(); }

  load() {
    this.svc.getCompanies({ search: this.search, status: this.statusFilter }).subscribe({
      next: (r) => { this.companies = r.companies; this.total = r.total; }
    });
  }

  open(orgId: string) { this.router.navigate(['/admin/companies', orgId]); }

  planBg(p: string) { return p === 'premium' ? '#dbeafe' : p === 'basic' ? '#f3f4f6' : '#f3f4f6'; }
  planColor(p: string) { return p === 'premium' ? '#1d4ed8' : '#374151'; }
  statusBg(s: string) { return s === 'active' ? '#dcfce7' : s === 'setup' ? '#fee2e2' : '#fef9c3'; }
  statusColor(s: string) { return s === 'active' ? '#166534' : s === 'setup' ? '#991b1b' : '#854d0e'; }
}
```

- [ ] **Step 3: Create company profile component**

```ts
// frontend/src/app/features/admin/companies/company-profile.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-company-profile',
  template: `
    <div style="padding:24px" *ngIf="company">
      <!-- Back -->
      <button (click)="router.navigate(['/admin/companies'])" style="background:none;border:none;color:#1e5fa8;font-size:13px;cursor:pointer;margin-bottom:16px">← All Companies</button>

      <!-- Header -->
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
        <div style="width:48px;height:48px;border-radius:10px;background:#534ab7;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800">
          {{company.name?.charAt(0)}}
        </div>
        <div>
          <div style="font-size:20px;font-weight:800;color:#111">{{company.name}}</div>
          <div style="font-size:12px;color:#6b7280">{{company.orgId}} · {{company.companyType}} · Joined {{company.createdAt | date:'d MMM yyyy'}}</div>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
          <span *ngIf="company.onboarding?.status === 'setup'"
            style="background:#fee2e2;color:#991b1b;padding:4px 12px;border-radius:10px;font-size:12px;font-weight:600">
            Setup — Step {{company.onboarding?.currentStep}} of 5
          </span>
          <button *ngIf="company.onboarding?.status === 'setup'" (click)="sendResumeLink()"
            style="padding:7px 14px;background:#1e5fa8;color:#fff;border:none;border-radius:6px;font-size:12px;cursor:pointer">
            Send Resume Link
          </button>
        </div>
      </div>

      <!-- Setup progress bar -->
      <div *ngIf="company.onboarding?.status === 'setup'"
        style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px 16px;margin-bottom:16px;display:flex;align-items:center;gap:12px;font-size:12px;color:#92400e">
        <span style="font-weight:600">Onboarding:</span>
        <div style="flex:1;background:#fde68a;border-radius:4px;height:6px">
          <div [style]="'width:' + ((company.onboarding?.completedSteps?.length || 0) / 5 * 100) + '%;background:#f59e0b;border-radius:4px;height:6px'"></div>
        </div>
        <span>{{company.onboarding?.completedSteps?.length || 0}} of 5 steps complete</span>
      </div>

      <!-- Tabs -->
      <div style="display:flex;border-bottom:1px solid #e5e7eb;margin-bottom:20px;gap:0">
        <div *ngFor="let t of tabs" (click)="activeTab=t.key"
          [style]="'padding:9px 16px;font-size:13px;cursor:pointer;border-bottom:2px solid ' + (activeTab===t.key ? '#1e5fa8' : 'transparent') + ';color:' + (activeTab===t.key ? '#1e5fa8' : '#6b7280') + ';font-weight:' + (activeTab===t.key ? '600' : '400')">
          {{t.label}}
        </div>
      </div>

      <!-- Overview tab -->
      <div *ngIf="activeTab === 'overview'">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
          <div *ngFor="let f of overviewFields()" style="background:#f9fafb;border-radius:8px;padding:12px">
            <div style="font-size:10px;color:#6b7280;font-weight:600;margin-bottom:3px">{{f.label}}</div>
            <div style="font-weight:700;font-size:13px" [style.color]="f.color || '#111'">{{f.value || '—'}}</div>
          </div>
        </div>
      </div>

      <!-- Sites tab -->
      <div *ngIf="activeTab === 'sites'">
        <div *ngFor="let s of company.sites" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px">
          <div style="font-weight:700;font-size:13px">{{s.siteName}}</div>
          <div style="font-size:12px;color:#6b7280;margin-top:2px">{{s.sector}} · {{s.division}} · {{s.city}}, {{s.state}}</div>
          <div *ngIf="s.clientName" style="font-size:12px;color:#6b7280">Client: {{s.clientName}} · Strength: {{s.sanctionedStrength}}</div>
        </div>
        <div *ngIf="!company.sites?.length" style="font-size:13px;color:#9ca3af">No sites added yet.</div>
      </div>

      <!-- Payout tab -->
      <div *ngIf="activeTab === 'payout'">
        <div style="background:#f9fafb;border-radius:8px;padding:16px">
          <div style="font-size:13px;font-weight:600;margin-bottom:10px">Payout Mode</div>
          <div style="font-size:13px;color:#374151">{{company.payoutConfig?.mode === 'own_razorpayx' ? 'Own RazorpayX Account' : 'NKAIZEN Managed'}}</div>
          <div *ngIf="company.payoutConfig?.bankAccount?.accountHolderName" style="margin-top:12px">
            <div style="font-size:12px;font-weight:600;margin-bottom:6px;color:#374151">Bank Account</div>
            <div style="font-size:12px;color:#6b7280">{{company.payoutConfig.bankAccount.accountHolderName}} — {{company.payoutConfig.bankAccount.bankName}}</div>
            <div style="font-size:12px;color:#6b7280">IFSC: {{company.payoutConfig.bankAccount.ifscCode}}</div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CompanyProfileComponent implements OnInit {
  company: any = null;
  activeTab = 'overview';
  tabs = [
    { key: 'overview', label: 'Overview' }, { key: 'sites', label: 'Sites' },
    { key: 'employees', label: 'Employees' }, { key: 'billing', label: 'Billing' },
    { key: 'payout', label: 'Payout' }
  ];

  constructor(private route: ActivatedRoute, public router: Router, private svc: AdminService) {}

  ngOnInit() {
    const orgId = this.route.snapshot.paramMap.get('orgId')!;
    this.svc.getCompany(orgId).subscribe({ next: (r) => { this.company = r.company; } });
  }

  sendResumeLink() {
    this.svc.sendResumeLink(this.company.orgId).subscribe({
      next: () => alert('Resume link sent to company admin email')
    });
  }

  overviewFields() {
    const c = this.company;
    return [
      { label: 'GST', value: c.gstNumber },
      { label: 'COMPANY TYPE', value: c.companyType?.replace('_', ' ').toUpperCase() },
      { label: 'PLAN', value: c.subscription?.plan },
      { label: 'EMPLOYEES', value: c.employeesCount },
      { label: 'PAYOUT MODE', value: c.payoutConfig?.mode === 'own_razorpayx' ? 'Own RazorpayX' : !c.payoutConfig?.bankAccount?.accountNumber ? 'Not configured' : 'NKAIZEN Managed', color: !c.payoutConfig?.bankAccount?.accountNumber ? '#d97706' : '#111' },
      { label: 'ADMIN EMAIL', value: c.contact?.email }
    ];
  }
}
```

- [ ] **Step 4: Create module + routing**

```ts
// frontend/src/app/features/admin/companies/companies-routing.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyListComponent } from './company-list.component';
import { CompanyProfileComponent } from './company-profile.component';

const routes: Routes = [
  { path: '', component: CompanyListComponent },
  { path: ':orgId', component: CompanyProfileComponent }
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class CompaniesRoutingModule {}
```

```ts
// frontend/src/app/features/admin/companies/companies.module.ts
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CompaniesRoutingModule } from './companies-routing.module';
import { CompanyListComponent } from './company-list.component';
import { CompanyProfileComponent } from './company-profile.component';

@NgModule({
  declarations: [CompanyListComponent, CompanyProfileComponent],
  imports: [CommonModule, FormsModule, CompaniesRoutingModule]
})
export class CompaniesModule {}
```

- [ ] **Step 5: Build check**

```bash
cd "main-project/frontend" && npx ng build --configuration development 2>&1 | tail -10
```
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/admin/ frontend/src/app/core/services/admin.service.ts
git commit -m "feat: add admin companies list and profile page with tabs and setup progress"
```

---

## Task 13: Integration tests

**Files:**
- Create: `backend/test/integration.onboarding.test.js`
- Create: `backend/test/integration.disburse.test.js`

- [ ] **Step 1: Write onboarding integration tests**

```js
// backend/test/integration.onboarding.test.js
const request = require('supertest');
const { app } = require('../src/app');

jest.mock('../src/models/User.model');
jest.mock('../src/models/Organization.model');
jest.mock('../src/services/onboardingService');

const onboardingService = require('../src/services/onboardingService');

describe('POST /api/v1/public/register', () => {
  it('returns 400 when required fields missing', async () => {
    const res = await request(app).post('/api/v1/public/register').send({ name: 'Test' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/);
  });

  it('returns 201 with orgId on success', async () => {
    onboardingService.createTenant.mockResolvedValue({ orgId: 'test-001', userId: 'uid1' });
    const res = await request(app).post('/api/v1/public/register').send({
      name: 'Test', email: 'a@b.com', password: 'P@ss1234', mobile: '9999', companyName: 'TestCo'
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('orgId', 'test-001');
  });

  it('returns 409 when email already registered', async () => {
    onboardingService.createTenant.mockRejectedValue(Object.assign(new Error('Email already registered'), { status: 409 }));
    const res = await request(app).post('/api/v1/public/register').send({
      name: 'Test', email: 'dup@b.com', password: 'P@ss1234', mobile: '9999', companyName: 'TestCo'
    });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/v1/public/verify-email', () => {
  it('returns 400 when otp is missing', async () => {
    const res = await request(app).post('/api/v1/public/verify-email').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
  });

  it('returns token on valid OTP', async () => {
    onboardingService.verifyEmail.mockResolvedValue({ token: 'jwt-token', orgId: 'test-001' });
    const res = await request(app).post('/api/v1/public/verify-email').send({ email: 'a@b.com', otp: '123456' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token', 'jwt-token');
  });
});
```

- [ ] **Step 2: Write disbursement integration tests**

```js
// backend/test/integration.disburse.test.js
const request = require('supertest');
const { app } = require('../src/app');

jest.mock('../src/services/razorpayxService');
jest.mock('../src/models/Organization.model');
jest.mock('../src/models/Employee.model');

const razorpayxService = require('../src/services/razorpayxService');

describe('POST /api/v1/payroll/disburse/webhook', () => {
  it('returns 400 on invalid signature', async () => {
    razorpayxService.verifyWebhookSignature.mockImplementation(() => { throw new Error('Invalid webhook signature'); });
    const res = await request(app)
      .post('/api/v1/payroll/disburse/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad')
      .send(JSON.stringify({ event: 'payout.processed', payload: { payout: { entity: { id: 'pay_001' } } } }));
    expect(res.status).toBe(400);
  });

  it('returns 200 on valid signature', async () => {
    razorpayxService.verifyWebhookSignature.mockReturnValue(undefined);
    const res = await request(app)
      .post('/api/v1/payroll/disburse/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'valid')
      .send(JSON.stringify({ event: 'payout.processed', payload: { payout: { entity: { id: 'pay_001' } } } }));
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
  });
});
```

- [ ] **Step 3: Run all tests**

```bash
cd "main-project/backend" && npm test 2>&1 | tail -20
```
Expected: All suites pass. Coverage above 40%.

- [ ] **Step 4: Commit**

```bash
git add backend/test/integration.onboarding.test.js backend/test/integration.disburse.test.js
git commit -m "test: add integration tests for onboarding routes and disbursement webhook"
```

---

## Task 14: Final verification

- [ ] **Step 1: Run full backend test suite**

```bash
cd "main-project/backend" && npm test -- --coverage 2>&1 | grep -E "Tests:|Coverage"
```
Expected: All tests pass. Global coverage ≥ 40%.

- [ ] **Step 2: Start backend in mock mode and smoke-test all new routes**

```bash
cd "main-project/backend" && LITE_MODE=true MOCK_DATA=true NODE_ENV=development node src/app.js &
sleep 2

# Registration
curl -s -X POST http://localhost:3000/api/v1/public/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"t@t.com","password":"P@ss123","mobile":"9999","companyName":"TestCo"}' | grep orgId

# Onboarding state
curl -s http://localhost:3000/api/v1/onboarding/state -H "Authorization: Bearer mock-token" | grep currentStep

# Admin companies
curl -s http://localhost:3000/api/v1/admin/companies -H "Authorization: Bearer mock-token" | grep SecureGuard

# Disburse
curl -s -X POST http://localhost:3000/api/v1/payroll/disburse \
  -H "Authorization: Bearer mock-token" \
  -H "Content-Type: application/json" \
  -d '{"payrollRunId":"run-001"}' | grep processing

kill %1
```
Expected: Each curl returns expected data.

- [ ] **Step 3: Frontend build check**

```bash
cd "main-project/frontend" && npx ng build --configuration development 2>&1 | grep -E "error|warning|Build"
```
Expected: `Build at:` with no errors.

- [ ] **Step 4: Final commit**

```bash
git add -A
git status
git commit -m "feat: complete company registration wizard, admin panel, and RazorpayX disbursement"
```
