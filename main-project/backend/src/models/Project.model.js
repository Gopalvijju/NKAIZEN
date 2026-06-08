const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  code: { type: String, required: true },
  description: String,
  clientName: String,
  startDate: Date,
  endDate: Date,
  status: { type: String, enum: ['active', 'on_hold', 'completed', 'cancelled'], default: 'active' },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }],
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  tags: [String]
}, {
  timestamps: true
});

projectSchema.index({ orgId: 1, code: 1 }, { unique: true });

module.exports = mongoose.model('Project', projectSchema);
