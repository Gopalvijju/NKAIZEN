const mongoose = require('mongoose');

const LicenseSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  clientName: String,
  licenseNo: { type: String, required: true },
  location: String,
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'expired', 'expiring_soon'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('License', LicenseSchema);
