const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  jobPostingId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting' },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  resumeUrl: String,
  source: { type: String, enum: ['linkedin', 'website', 'referral', 'portal', 'other'] },
  status: { 
    type: String, 
    enum: ['applied', 'screened', 'interview_scheduled', 'interview_done', 'offered', 'hired', 'rejected', 'on_hold'], 
    default: 'applied' 
  },
  interviews: [{
    round: String,
    date: Date,
    interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    feedback: String,
    rating: { type: Number, min: 1, max: 5 }
  }],
  currentSalary: Number,
  expectedSalary: Number,
  noticePeriodDays: Number,
  remarks: String
}, {
  timestamps: true
});

module.exports = mongoose.model('Candidate', candidateSchema);
