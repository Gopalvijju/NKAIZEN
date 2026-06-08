const mongoose = require('mongoose');

const vehicleLogSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  type: { type: String, enum: ['trip', 'fuel', 'maintenance'], required: true },
  
  // Trip details
  trip: {
    startOdometer: Number,
    endOdometer: Number,
    distanceKm: Number,
    startLocation: String,
    endLocation: String,
    purpose: String,
    startTime: Date,
    endTime: Date
  },

  // Fuel details
  fuel: {
    quantityLitres: Number,
    cost: Number,
    odometerReading: Number,
    receiptUrl: String,
    stationName: String
  },

  // Maintenance details
  maintenance: {
    serviceType: String,
    description: String,
    cost: Number,
    odometerReading: Number,
    nextServiceOdometer: Number
  },

  remarks: String,
  createdAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

vehicleLogSchema.index({ vehicleId: 1, createdAt: -1 });

module.exports = mongoose.model('VehicleLog', vehicleLogSchema);
