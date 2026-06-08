const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  date: { type: Date, required: true },

  // Status
  status: { type: String, enum: ['present','absent','half_day','leave','public_holiday','weekly_off','on_duty','wfh'], required: true },
  leaveType: { type: String, enum: ['CL','SL','EL','CO','LOP','maternity','paternity','emergency','other'] },

  // Check-in / Check-out
  checkIn: {
    time: Date,
    mode: { type: String, enum: ['biometric','mobile_gps','manual','qr_code','web','face_recognition'] },
    latitude: Number,
    longitude: Number,
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  checkOut: {
    time: Date,
    mode: { type: String, enum: ['biometric','mobile_gps','manual','qr_code','web','face_recognition'] },
    latitude: Number,
    longitude: Number
  },

  // Hours
  workedHours: Number,
  overtimeHours: { type: Number, default: 0 },
  nightShift: { type: Boolean, default: false },
  shiftName: String,

  // Billing
  isBilled: { type: Boolean, default: false },
  billedHours: Number,

  // WFH (IT)
  wfhApproved: { type: Boolean, default: false },
  wfhApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  projectTimesheet: [{
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    hours: Number,
    description: String
  }],

  isLocked: { type: Boolean, default: false },
  lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lockedAt: Date,
  remarks: String
}, {
  timestamps: true
});

attendanceSchema.index({ orgId: 1, date: 1, employeeId: 1 }, { unique: true });
attendanceSchema.index({ orgId: 1, siteId: 1, date: 1 });
attendanceSchema.index({ orgId: 1, date: 1, status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
