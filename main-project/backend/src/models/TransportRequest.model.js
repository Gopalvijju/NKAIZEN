const mongoose = require('mongoose');

const transportRequestSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  type: { type: String, enum: ['regular_pickup', 'regular_drop', 'adhoc_visit', 'field_trip'], required: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  pickupLocation: String,
  dropLocation: String,
  requestedDate: Date,
  requestedTime: String,
  status: { type: String, enum: ['pending', 'assigned', 'completed', 'cancelled'], default: 'pending' },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }, // Role: driver
  remarks: String
}, {
  timestamps: true
});

module.exports = mongoose.model('TransportRequest', transportRequestSchema);
