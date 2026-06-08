const mongoose = require('mongoose');

const jobPostingSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  jobCode: { type: String, required: true },
  title: { type: String, required: true },
  department: String,
  location: String,
  division: { type: String, enum: ['IT', 'NonIT'], required: true },
  type: { type: String, enum: ['full_time', 'part_time', 'contract', 'internship'], default: 'full_time' },
  description: { type: String, required: true },
  requirements: [String],
  salaryRange: {
    min: Number,
    max: Number,
    currency: { type: String, default: 'INR' }
  },
  status: { type: String, enum: ['draft', 'open', 'closed', 'on_hold'], default: 'draft' },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  expiryDate: Date,
  urgency: { type: String, enum: ['low', 'normal', 'high', 'critical'], default: 'normal' },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});

jobPostingSchema.index({ orgId: 1, jobCode: 1 }, { unique: true });

module.exports = mongoose.model('JobPosting', jobPostingSchema);
