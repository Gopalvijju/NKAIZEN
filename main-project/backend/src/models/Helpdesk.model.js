const mongoose = require('mongoose');

const helpdeskSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  ticketNumber: { type: String, required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  category: { 
    type: String, 
    enum: ['payroll', 'hr', 'attendance', 'it_support', 'general', 'grievance'], 
    required: true 
  },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  status: { 
    type: String, 
    enum: ['open', 'in_progress', 'resolved', 'closed', 'on_hold'], 
    default: 'open' 
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolutionNotes: String,
  resolvedAt: Date,
  attachments: [String],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

helpdeskSchema.index({ orgId: 1, ticketNumber: 1 }, { unique: true });

module.exports = mongoose.model('Helpdesk', helpdeskSchema);
