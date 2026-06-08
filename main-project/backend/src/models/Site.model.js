const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  postName: { type: String, required: true },
  requiredStrength: { type: Number, default: 1 },
  shifts: [{ shiftName: String, startTime: String, endTime: String, strength: Number }],
  weaponAuthorized: { type: Boolean, default: false },
  cctvMonitoring: { type: Boolean, default: false }
}, { _id: true });

const siteSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  siteCode: { type: String, required: true },
  siteName: { type: String, required: true },
  address: String,
  city: String,
  state: String,
  pincode: String,

  // Links
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
  clientName: String,
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },

  // Classification
  division: { type: String, enum: ['IT','NonIT'], required: true },
  sector: { type: String, required: true },

  // Operational
  supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  sanctionedStrength: { type: Number, default: 0 },
  deployedStrength: { type: Number, default: 0 },
  costCenter: String,

  // SLA
  slaParameters: {
    attendanceThreshold: { type: Number, default: 90 },
    responseTimeMins: { type: Number, default: 60 },
    reportingFrequency: String
  },

  // Security-specific
  posts: [postSchema],

  // Facility-specific
  floorArea: Number,
  cleaningFrequency: String,
  ppmScheduleIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'PPMSchedule' }],

  // IT-specific
  serverRoom: { type: Boolean, default: false },
  networkEquipmentCount: Number,

  status: { type: String, enum: ['active','inactive','setup','closed'], default: 'setup' },
  goLiveDate: Date,
  closedDate: Date,

  // Geolocation for mobile check-in
  latitude: Number,
  longitude: Number,
  geofenceRadius: { type: Number, default: 200 }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

siteSchema.index({ orgId: 1, sector: 1, status: 1 });

module.exports = mongoose.model('Site', siteSchema);
