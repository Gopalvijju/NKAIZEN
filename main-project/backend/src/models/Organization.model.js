const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  orgId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  slug: { type: String, lowercase: true, trim: true },
  domain: String,
  logo: String,
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
    country: { type: String, default: 'India' }
  },
  contact: {
    email: String,
    phone: String,
    website: String
  },
  settings: {
    branding: {
      primaryColor: { type: String, default: '#1e5fa8' },
      secondaryColor: { type: String, default: '#534ab7' },
      accentColor: { type: String, default: '#f59e0b' },
      logoUrl: String,
      faviconUrl: String
    },
    currency: { type: String, default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    language: { type: String, default: 'en' },
    fiscalYearStart: { type: Number, default: 4 }, // April
    workingDaysPerMonth: { type: Number, default: 26 }
  },
  subscription: {
    plan: { type: String, enum: ['free', 'basic', 'premium', 'enterprise'], default: 'free' },
    status: { type: String, enum: ['active', 'trialing', 'past_due', 'canceled'], default: 'trialing' },
    expiresAt: Date,
    trialEndsAt: Date,
    purchasedSeats: { type: Number, default: 5 },
    // Stripe fields (preserved for future use)
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    // Razorpay fields (primary billing gateway for India)
    razorpayCustomerId: String,
    razorpaySubscriptionId: String,
    // Square fields (sandbox / international testing)
    squareCustomerId: String,
    squareSubscriptionId: String,
    paymentGateway: { type: String, enum: ['razorpay', 'stripe', 'square', 'none'], default: 'razorpay' },
    // Module-level feature flags override (enterprise tenants can toggle)
    modules: [{ type: String }]
  },
  oidc: {
    enabled: { type: Boolean, default: false },
    issuerUrl: String,       // Azure: https://login.microsoftonline.com/{tenant}/v2.0
    clientId: String,
    clientSecretEnc: String, // AES-256-GCM encrypted — never stored plaintext
    redirectUri: String,
    // Group-to-role mappings: { 'AzureGroupName': 'hr_mgr', ... }
    roleMappings: { type: mongoose.Schema.Types.Mixed, default: {} },
    scimToken: String,       // Bearer token for SCIM provisioning endpoint
    scimEnabled: { type: Boolean, default: false }
  },
  branches: [{
    name: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    subscriptionActive: { type: Boolean, default: false }
  }],
  isActive: { type: Boolean, default: true },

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
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      if (ret.payoutConfig) delete ret.payoutConfig.razorpayxKeySecret;
      if (ret.oidc) { delete ret.oidc.clientSecretEnc; delete ret.oidc.scimToken; }
      return ret;
    }
  }
});

module.exports = mongoose.model('Organization', organizationSchema);
