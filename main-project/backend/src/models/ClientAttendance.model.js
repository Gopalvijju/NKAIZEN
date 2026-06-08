const mongoose = require('mongoose');

const ClientAttendanceSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  clientName: String,
  phone: String,
  contactPerson: String,
  month: String,
  isOld: { type: Boolean, default: false },
  otType: { type: String, default: 'Days' },
  mode: { type: String, default: 'All' },
  status: { type: String, default: 'saved' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ClientAttendance', ClientAttendanceSchema);
