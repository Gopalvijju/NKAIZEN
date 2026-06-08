const mongoose = require('mongoose');

const rosterSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  date: { type: Date, required: true },
  shift: { 
    type: String, 
    enum: ['Day', 'Night', 'General', 'Reliever', 'Off'], 
    default: 'Day' 
  },
  startTime: String, // e.g., "08:00"
  endTime: String,   // e.g., "20:00"
  status: { 
    type: String, 
    enum: ['planned', 'confirmed', 'cancelled', 'absent_flagged'], 
    default: 'planned' 
  },
  isReliefAssigned: { type: Boolean, default: false },
  reliefEmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { 
  timestamps: true 
});

// Index for quick lookups during attendance marking
rosterSchema.index({ orgId: 1, siteId: 1, date: 1 });
rosterSchema.index({ orgId: 1, employeeId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Roster', rosterSchema);
