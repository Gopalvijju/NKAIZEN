const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true },
  type: { 
    type: String, 
    enum: ['security_breach', 'theft', 'medical_emergency', 'fire', 'equipment_failure', 'SLA_violation', 'other'],
    required: true 
  },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  status: { type: String, enum: ['reported', 'investigating', 'resolved', 'closed'], default: 'reported' },
  
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reportDate: { type: Date, default: Date.now },
  
  description: { type: String, required: true },
  location: {
    latitude: Number,
    longitude: Number,
    accuracy: Number
  },
  
  photos: [String], // URLs to photos
  
  actionTaken: String,
  resolvedDate: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  remarks: String
}, {
  timestamps: true
});

incidentSchema.index({ orgId: 1, siteId: 1, reportDate: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
