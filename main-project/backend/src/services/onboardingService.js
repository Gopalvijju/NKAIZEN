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

  const token = jwt.sign(
    { orgId, step: org.onboarding.currentStep },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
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
