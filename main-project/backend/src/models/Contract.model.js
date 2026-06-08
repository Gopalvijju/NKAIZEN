const mongoose = require('mongoose');

const slaSchema = new mongoose.Schema({
  parameter: String,
  target: String,
  penalty: String
}, { _id: false });

const billingTermSchema = new mongoose.Schema({
  billingCycle: { type: String, enum: ['monthly','quarterly','milestone','on_demand'], default: 'monthly' },
  paymentTermsDays: { type: Number, default: 30 },
  gstApplicable: { type: Boolean, default: true },
  gstRate: { type: Number, default: 18 },
  tdsRate: Number,
  billingBasis: { type: String, enum: ['man_days','fixed','t_and_m','milestone','per_trip'], default: 'man_days' },
  ratePerManDay: Number,
  fixedMonthlyAmount: Number
}, { _id: false });

const contractSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  contractNumber: { type: String, required: true },
  version: { type: Number, default: 1 },

  // Links
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },

  // Details
  title: { type: String, required: true },
  division: { type: String, enum: ['IT','NonIT'], required: true },
  sector: { type: String, required: true },
  serviceType: [String],
  scopeOfWork: String,
  deliverables: [String],

  // Parties
  clientName: { type: String, required: true },
  clientGst: String,
  clientSignatory: String,
  nkaizenSignatory: String,

  // Financials
  contractValue: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  billingTerms: billingTermSchema,

  // Dates
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  signedDate: Date,
  renewalDate: Date,
  noticePeriodDays: { type: Number, default: 30 },

  // Status
  status: { type: String, enum: ['draft','pending_approval','active','expired','terminated','renewed','on_hold'], default: 'draft' },
  approvalStatus: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // SLA
  slaTerms: [slaSchema],

  // Sites created from this contract
  siteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Site' }],

  // Renewal
  autoRenew: { type: Boolean, default: false },
  renewalAlertDays: { type: Number, default: 60 },
  renewalAlertSent30: { type: Boolean, default: false },
  renewalAlertSent60: { type: Boolean, default: false },
  renewalAlertSent90: { type: Boolean, default: false },

  // Amendments
  amendments: [{
    amendmentNumber: Number,
    description: String,
    effectiveDate: Date,
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    documentUrl: String,
    createdAt: { type: Date, default: Date.now }
  }],

  // Documents
  documentUrl: String,
  attachments: [{ name: String, url: String }],

  // Post-win operations trigger
  workforceRequisitionRaised: { type: Boolean, default: false },
  onboardingChecklistCreated: { type: Boolean, default: false },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

contractSchema.index({ orgId: 1, status: 1 });
contractSchema.index({ orgId: 1, endDate: 1 });

contractSchema.virtual('daysToExpiry').get(function() {
  if (!this.endDate) return null;
  return Math.ceil((new Date(this.endDate) - Date.now()) / (1000 * 60 * 60 * 24));
});

contractSchema.virtual('isExpiringSoon').get(function() {
  const days = this.daysToExpiry;
  return days !== null && days <= 60 && days > 0;
});

module.exports = mongoose.model('Contract', contractSchema);
