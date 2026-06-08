const mongoose = require('mongoose');

const userAuditSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orgId:       { type: String, required: true, index: true },
  action:      { type: String, required: true, index: true },
  entity:      { type: String },          // 'Employee', 'Payroll', 'Leave', etc.
  entityId:    { type: String },          // ID of the affected document
  changedFields: [{ type: String }],
  previousValues: { type: mongoose.Schema.Types.Mixed },
  newValues:    { type: mongoose.Schema.Types.Mixed },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ipAddress:   { type: String },
  userAgent:   { type: String },
  severity:    { type: String, enum: ['info', 'warning', 'critical'], default: 'info', index: true },
  metadata:    { type: mongoose.Schema.Types.Mixed },
  timestamp:   { type: Date, default: Date.now, index: true }
}, { timestamps: true });

userAuditSchema.index({ orgId: 1, timestamp: -1 });
userAuditSchema.index({ orgId: 1, action: 1 });

module.exports = mongoose.model('UserAudit', userAuditSchema);
