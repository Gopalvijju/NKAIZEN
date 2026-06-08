const mongoose = require('mongoose');

const sprintSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true },
  goal: String,
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['planned', 'active', 'completed'], default: 'planned' }
}, {
  timestamps: true
});

module.exports = mongoose.model('Sprint', sprintSchema);
