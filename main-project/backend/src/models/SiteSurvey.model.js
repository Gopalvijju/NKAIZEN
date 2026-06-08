const mongoose = require('mongoose');

const surveySectionSchema = new mongoose.Schema({
  title: String,
  fields: [{
    label: String,
    value: mongoose.Schema.Types.Mixed,
    type: { type: String, enum: ['text', 'number', 'boolean', 'photo', 'select'] }
  }]
}, { _id: false });

const siteSurveySchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  surveyorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  siteName: { type: String, required: true },
  siteAddress: String,
  geolocation: {
    lat: Number,
    lng: Number
  },

  // Operational Analysis
  manpowerRequirements: [{
    postName: String,
    shifts: Number,
    strengthPerShift: Number,
    totalStrength: Number,
    grade: String
  }],

  equipmentNeeded: [{
    item: String,
    quantity: Number,
    providedBy: { type: String, enum: ['NKAIZEN', 'Client'] }
  }],

  // Risk Assessment
  risks: [{
    category: { type: String, enum: ['Perimeter', 'Fire', 'Entry/Exit', 'Lighting', 'Surveillance'] },
    finding: String,
    severity: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'] },
    recommendation: String
  }],

  // Photos
  attachments: [{
    name: String,
    url: String,
    category: String,
    uploadedAt: { type: Date, default: Date.now }
  }],

  // Dynamic Sections (for flexibility)
  customSections: [surveySectionSchema],

  status: { type: String, enum: ['draft', 'submitted', 'reviewed', 'approved'], default: 'draft' },
  submittedAt: Date,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewNotes: String
}, {
  timestamps: true
});

siteSurveySchema.index({ orgId: 1, leadId: 1 });
siteSurveySchema.index({ orgId: 1, status: 1 });

module.exports = mongoose.model('SiteSurvey', siteSurveySchema);
