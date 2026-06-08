const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  accountNumber: { type: String, required: true },
  companyName: { type: String, required: true },
  industry: String,
  companySize: String,
  website: String,
  gstNumber: String,
  pan: String,
  billingAddress: String,
  city: String,
  state: String,
  pincode: String,

  // Services
  activeServices: [{ type: String, enum: ['IT','Security','Facility','Transport','Office','Healthcare'] }],
  divisions: [{ type: String, enum: ['IT','NonIT'] }],

  // Relationships
  accountManagerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contacts: [{
    name: { type: String, required: true },
    designation: String,
    phone: String,
    email: String,
    isPrimary: { type: Boolean, default: false },
    decisionMaker: { type: Boolean, default: false },
    department: String
  }],

  // Contracts & Revenue
  contractIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Contract' }],
  siteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Site' }],
  totalContractValue: { type: Number, default: 0 },
  mtdRevenue: { type: Number, default: 0 },
  ytdRevenue: { type: Number, default: 0 },

  // Health
  healthScore: { type: Number, default: 50, min: 0, max: 100 },
  healthFactors: {
    paymentBehaviour: { type: Number, default: 50 },
    complaintFrequency: { type: Number, default: 50 },
    contractTenure: { type: Number, default: 50 },
    renewalHistory: { type: Number, default: 50 }
  },
  atRisk: { type: Boolean, default: false },
  atRiskReason: String,

  // Communication
  lastContactDate: Date,
  nextFollowUpDate: Date,
  communicationPreference: { type: String, enum: ['whatsapp','email','phone','portal'], default: 'email' },

  status: { type: String, enum: ['prospect','active','at_risk','churned','inactive'], default: 'prospect' }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

accountSchema.index({ orgId: 1, status: 1 });

accountSchema.methods.recalculateHealthScore = function() {
  const f = this.healthFactors;
  this.healthScore = Math.round((f.paymentBehaviour + f.complaintFrequency + f.contractTenure + f.renewalHistory) / 4);
  this.atRisk = this.healthScore < 50;
};

module.exports = mongoose.model('Account', accountSchema);
