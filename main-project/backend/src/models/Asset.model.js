const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  assetCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['Uniform', 'Communication', 'IT_Hardware', 'Vehicle_Asset', 'Safety_Gear', 'Other'], required: true },
  
  brand: String,
  model: String,
  serialNumber: String,
  
  purchaseDate: Date,
  cost: Number,
  
  status: { type: String, enum: ['in_store', 'assigned', 'damaged', 'maintenance', 'retired'], default: 'in_store' },
  currentAssignee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
  
  specifications: mongoose.Schema.Types.Mixed,
  qrCode: String
}, {
  timestamps: true
});

assetSchema.index({ orgId: 1, assetCode: 1 });
assetSchema.index({ orgId: 1, status: 1 });

module.exports = mongoose.model('Asset', assetSchema);
