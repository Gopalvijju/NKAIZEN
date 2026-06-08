const mongoose = require('mongoose');

const ReceiptSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  billId: { type: mongoose.Schema.Types.ObjectId, ref: 'Billing' },
  receiptNo: { type: String, required: true },
  date: { type: Date, required: true },
  amount: { type: Number, required: true },
  paymentMode: String,
  remarks: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Receipt', ReceiptSchema);
