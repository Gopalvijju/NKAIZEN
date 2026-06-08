const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  orgId: { type: String, required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Hardware', 'Software', 'Consumable', 'Furniture', 'Uniform', 'Equipment'],
    default: 'Hardware'
  },
  quantity: { type: Number, default: 0 },
  minStock: { type: Number, default: 5 },
  unitPrice: { type: Number, default: 0 },
  location: { type: String },
  status: { 
    type: String, 
    enum: ['In Stock', 'Low Stock', 'Out of Stock', 'Damaged'],
    default: 'In Stock'
  },
  lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

inventorySchema.index({ orgId: 1, sku: 1 }, { unique: true });
inventorySchema.index({ orgId: 1, category: 1 });

module.exports = mongoose.model('Inventory', inventorySchema);
