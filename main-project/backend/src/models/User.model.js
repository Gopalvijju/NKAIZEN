const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: [
      'super_admin', 'master', 'admin', 'manager', 'employee',
      'ceo','cto','group_hr','group_finance','group_sales',
      'it_pm','it_ops','helpdesk_mgr','software_sales','it_hr','it_finance',
      'it_asset','devops','it_technician','software_client',
      'gm','ops_mgr','hr_mgr','sales_mgr','finance_mgr',
      'site_supervisor','fleet_mgr','facility_engineer','hk_supervisor',
      'security_guard','driver','hk_staff','vendor','client_external'
    ],
    required: true
  },
  sector: { type: String, enum: ['IT','Security','Facility','Transport','Office','Healthcare','All'], default: 'All' },
  division: { type: String, enum: ['IT','NonIT','Both'], default: 'Both' },
  language: { type: String, enum: ['en','hi','ta','te','kn','mr','bn'], default: 'en' },
  siteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Site' }],
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  refreshTokens: [String],
  permissions: [String],
  avatar: String,
  deviceTokens: [String],
  emailVerified:      { type: Boolean, default: false },
  emailOtpHash:       String,
  emailOtpExpiry:     Date,
  mustChangePassword: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { virtuals: true, transform: (doc, ret) => { delete ret.passwordHash; delete ret.refreshTokens; return ret; } }
});

userSchema.index({ orgId: 1, email: 1 }, { unique: true });

userSchema.methods.comparePassword = async function(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async (plain) => bcrypt.hash(plain, 12);

module.exports = mongoose.model('User', userSchema);
