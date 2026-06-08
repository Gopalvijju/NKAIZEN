const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  type: { type: String, enum: ['aadhaar','pan','passport','driving_license','medical_cert','police_verification','bank_passbook','educational','other'] },
  number: String,
  fileUrl: String,
  expiryDate: Date,
  verifiedAt: Date,
  isExpired: { type: Boolean, default: false }
}, { _id: false });

const bankSchema = new mongoose.Schema({
  accountNumber: String,
  ifscCode: String,
  bankName: String,
  branchName: String,
  accountType: { type: String, enum: ['savings','current'], default: 'savings' }
}, { _id: false });

const employeeSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  empCode: { type: String, required: true },
  name: { type: String, required: true },
  fatherName: String,
  dob: Date,
  gender: { type: String, enum: ['male','female','other'] },
  phone: { type: String, required: true },
  alternatePhone: String,
  email: String,
  presentAddress: String,
  permanentAddress: String,

  // Employment
  designation: { type: String, required: true },
  department: String,
  division: { type: String, enum: ['IT','NonIT'], required: true },
  sector: { type: String, enum: ['IT','ITES','ManagedServices','Software','Security','Facility','Transport','Office','Manufacturing','Healthcare'], required: true },
  grade: { type: String, required: true },
  employmentType: { type: String, enum: ['permanent','contractual','third_party','intern'], required: true },
  siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },

  // Dates
  joiningDate: { type: Date, required: true },
  probationEndDate: Date,
  confirmationDate: Date,
  exitDate: Date,
  exitReason: { type: String, enum: ['resignation','termination','retirement','absconding','other'] },

  // Status
  status: { type: String, enum: ['active','on_leave','notice_period','exited','suspended'], default: 'active' },

  // IT-specific
  skills: [String],
  certifications: [{ name: String, issuedBy: String, expiryDate: Date }],
  currentProjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  billableStatus: { type: String, enum: ['billable','bench','training','internal'], default: 'billable' },

  // Non-IT specific
  uniformIssued: { type: Boolean, default: false },
  equipmentIssued: [{ item: String, issuedDate: Date, returnDate: Date }],
  policeVerificationStatus: { type: String, enum: ['pending','submitted','approved','rejected'] },
  medicalFitness: { type: Boolean, default: false },
  psaraRegistered: { type: Boolean, default: false },

  // Documents & Bank
  documents: [documentSchema],
  bankDetails: bankSchema,

  // Statutory
  uan: String,
  esicNumber: String,
  pan: String,
  aadhaar: String,

  // Payroll config
  salaryGrade: String,
  ctc: Number,
  basic: { type: Number, default: 0 },
  hra: { type: Number, default: 0 },
  conveyance: { type: Number, default: 0 },
  specialAllowance: { type: Number, default: 0 },
  otherAllowance: { type: Number, default: 0 },
  pfApplicable: { type: Boolean, default: true },
  esiApplicable: { type: Boolean, default: true },
  ptApplicable: { type: Boolean, default: true },
  razorpayFundAccountId: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

employeeSchema.index({ orgId: 1, empCode: 1 }, { unique: true });
employeeSchema.index({ orgId: 1, siteId: 1, status: 1 });
employeeSchema.index({ orgId: 1, division: 1, sector: 1 });

employeeSchema.virtual('age').get(function() {
  if (!this.dob) return null;
  return Math.floor((Date.now() - new Date(this.dob)) / (365.25 * 24 * 60 * 60 * 1000));
});

module.exports = mongoose.model('Employee', employeeSchema);
