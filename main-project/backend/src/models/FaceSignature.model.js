const mongoose = require('mongoose');

/**
 * Descriptor Schema
 * Stores individual face descriptors with metadata
 * Supports efficient similarity queries and maintains source tracking
 */
const descriptorSchema = new mongoose.Schema({
  label: { 
    type: String, 
    default: () => `descriptor-${Date.now()}`
  },
  descriptor: { 
    type: [Number], 
    required: true,
    validate: {
      validator: function(v) {
        return Array.isArray(v) && v.length > 0 && v.length <= 1024 && v.every(n => typeof n === 'number');
      },
      message: 'Descriptor must be a numeric array with 1-1024 elements'
    }
  },
  source: {
    type: String,
    enum: ['enrollment', 'attendance', 'verification', 'manual', 'import'],
    default: 'enrollment'
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    default: 1.0
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    expires: 86400 * 365 * 2 // Auto-expire old descriptors after 2 years (optional)
  }
}, { _id: true });

/**
 * Face Signature Schema
 * Stores one-to-many relationship between employees and their face descriptors
 * Ensures efficient indexing for organizational isolation and employee lookup
 */
const faceSignatureSchema = new mongoose.Schema({
  orgId: { 
    type: String, 
    required: true, 
    index: true,
    description: 'Organization ID for tenant isolation'
  },
  employeeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Employee', 
    required: true, 
    index: true,
    description: 'Reference to Employee document'
  },
  descriptors: { 
    type: [descriptorSchema], 
    default: [],
    description: 'Array of facial descriptors for this employee'
  },
  
  // Metadata
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active'
  },
  totalEnrollments: {
    type: Number,
    default: 0
  },
  lastMatchedAt: Date,
  lastMatchedBy: String // User ID who last used this signature
}, { 
  timestamps: true,
  description: 'Stores facial encodings/descriptors for employees'
});

// Composite unique index for org + employee isolation
faceSignatureSchema.index({ orgId: 1, employeeId: 1 }, { unique: true });

// Index for finding signatures by org (for bulk operations)
faceSignatureSchema.index({ orgId: 1, status: 1 });

// Index for finding recently matched signatures
faceSignatureSchema.index({ lastMatchedAt: -1 });

// Middleware to update totalEnrollments before save
faceSignatureSchema.pre('save', function(next) {
  if (this.descriptors) {
    this.totalEnrollments = this.descriptors.length;
  }
  next();
});

module.exports = mongoose.model('FaceSignature', faceSignatureSchema);
