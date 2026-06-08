const mongoose = require('mongoose');

const BillingSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  month: { type: String, required: true },
  year: String,
  billNo: String,
  billDate: Date,
  type: { type: String, default: 'Normal' },
  from: Date,
  to: Date,
  amount: Number,
  status: { type: String, enum: ['draft', 'generated', 'sent', 'paid'], default: 'draft' },
  natureOfSupply: String,
  placeOfSupply: String,
  poNo: String,
  jpCode: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Billing', BillingSchema);
