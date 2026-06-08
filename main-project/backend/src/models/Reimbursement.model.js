const mongoose = require('mongoose');

const reimbursementSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  claimType: { 
    type: String, 
    enum: ['travel', 'food', 'medical', 'internet', 'training', 'other'], 
    required: true 
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  billDate: Date,
  description: String,
  attachments: [String],
  status: { 
    type: String, 
    enum: ['draft', 'submitted', 'pending_manager', 'pending_finance', 'approved', 'paid', 'rejected'], 
    default: 'submitted' 
  },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  managerRemarks: String,
  financeRemarks: String,
  processedAt: Date
}, {
  timestamps: true
});

module.exports = mongoose.model('Reimbursement', reimbursementSchema);
