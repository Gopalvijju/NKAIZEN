const mongoose = require('mongoose');

const VehicleSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  regNo: { type: String, required: true, unique: true },
  model: String,
  type: { type: String, enum: ['Sedan', 'SUV', 'Bus', 'Truck'], default: 'Sedan' },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  driverName: String,
  fuelLevel: { type: Number, default: 100 },
  status: { type: String, enum: ['Available', 'On Trip', 'Maintenance'], default: 'Available' },
  lastServiceDate: Date,
  insuranceExpiry: Date,
  currentOdometer: { type: Number, default: 0 },
  gpsDeviceId: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vehicle', VehicleSchema);
