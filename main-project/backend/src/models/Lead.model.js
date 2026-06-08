const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ['call','email','whatsapp','meeting','site_visit','note','task'] },
  subject: String,
  notes: String,
  outcome: String,
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  scheduledAt: Date,
  completedAt: Date
}, { timestamps: true });

const leadSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  leadNumber: { type: String, required: true },

  // Client info
  companyName: { type: String, required: true },
  contactName: String,
  contactPhone: String,
  contactEmail: String,
  designation: String,
  industry: String,
  companySize: String,
  website: String,
  gstNumber: String,
  address: String,
  city: String,
  state: String,

  // Lead details
  source: { type: String, enum: ['website','whatsapp','cold_call','referral','email_campaign','linkedin','trade_expo','tender','walk_in','other'] },
  sector: { type: String, enum: ['IT','ITES','ManagedServices','Software','Security','Facility','Transport','Office','Healthcare','Manufacturing'], required: true },
  division: { type: String, enum: ['IT','NonIT'], required: true },
  serviceType: [String],
  estimatedValue: Number,
  currency: { type: String, default: 'INR' },
  expectedCloseDate: Date,
  probability: { type: Number, min: 0, max: 100, default: 20 },

  // Pipeline
  stage: {
    type: String,
    enum: ['prospect','initial_contact','requirement_study','proposal_submitted','negotiation','contract_signing','won','lost','on_hold','rfp_received','technical_eval','commercial_nego','legal_review','po_received','site_survey','manpower_sizing','mobilization'],
    default: 'prospect'
  },
  status: { type: String, enum: ['active','won','lost','dormant'], default: 'active' },
  lostReason: String,

  // Scoring
  score: { type: Number, default: 0, min: 0, max: 100 },
  scoreBreakdown: {
    budgetConfirmed: { type: Boolean, default: false },
    decisionMakerIdentified: { type: Boolean, default: false },
    timelineKnown: { type: Boolean, default: false },
    requirementDocumented: { type: Boolean, default: false },
    competitorAssessed: { type: Boolean, default: false }
  },

  // Assignment
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  // Account link (after conversion)
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },

  // Activities
  activities: [activitySchema],
  nextAction: String,
  nextActionDate: Date,
  lastContactDate: Date,

  // Attachments
  attachments: [{ name: String, url: String, uploadedAt: Date }],

  // IT-specific
  rfpDocumentUrl: String,
  technicalRequirements: String,
  poNumber: String,

  // Non-IT specific
  numberOfPosts: Number,
  numberOfShifts: Number,
  siteAddress: String,
  manpowerSpecs: {
    guardGrade: { type: String, enum: ['A','B','C'] },
    minHeight: Number,
    minEducation: String,
    languageRequired: [String]
  },
  equipmentRequirements: [{
    item: String,
    quantity: Number,
    isProvidedByClient: { type: Boolean, default: false }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

leadSchema.index({ orgId: 1, stage: 1, status: 1 });
leadSchema.index({ orgId: 1, assignedTo: 1 });
leadSchema.index({ orgId: 1, sector: 1, division: 1 });

leadSchema.pre('save', function(next) {
  const sb = this.scoreBreakdown;
  const score = [sb.budgetConfirmed, sb.decisionMakerIdentified, sb.timelineKnown, sb.requirementDocumented, sb.competitorAssessed]
    .filter(Boolean).length * 20;
  this.score = score;
  next();
});

module.exports = mongoose.model('Lead', leadSchema);
