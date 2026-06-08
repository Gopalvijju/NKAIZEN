const mongoose = require('mongoose');

const sslgLogSchema = new mongoose.Schema({
  orgId: { type: String, required: true },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  date: { type: Date, default: Date.now },
  
  // Metrics
  sanctionedStrength: { type: Number, default: 0 },
  actualDeployment: { type: Number, default: 0 },
  attendanceRate: { type: Number, default: 0 },
  
  // Compliance & SLA
  incidentsLogged: { type: Number, default: 0 },
  slaComplianceRate: { type: Number, default: 100 },
  peaceOfMindScore: { type: Number, default: 100 }, // 0-100
  
  // Breach Details
  breaches: [{
    parameter: String,
    expected: String,
    actual: String,
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
    status: { type: String, enum: ['open', 'acknowledged', 'resolved', 'billed_credit'] }
  }],
  
  // Automation Status
  autoCreditApplied: { type: Boolean, default: false },
  clientNotified: { type: Boolean, default: false },
  
  lastCalculated: { type: Date, default: Date.now }
}, { timestamps: true });

sslgLogSchema.index({ orgId: 1, contractId: 1, date: 1 }, { unique: true });
sslgLogSchema.index({ orgId: 1, peaceOfMindScore: 1 });

module.exports = mongoose.model('SSLGLog', sslgLogSchema);
