const mongoose = require('mongoose');

const MaintenanceSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  asset: { type: String, required: true },
  type: { type: String, enum: ['Preventive', 'Corrective'], default: 'Preventive' },
  schedule: { type: Date, required: true },
  assignedTo: String,
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
  cost: Number,
  remarks: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Maintenance', MaintenanceSchema);
