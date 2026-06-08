require('dotenv').config();
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle.model');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';

    const vehicle = await Vehicle.findOneAndUpdate(
      { regNo: 'KA-01-MJ-1234' },
      {
        orgId,
        regNo: 'KA-01-MJ-1234',
        model: 'Maruti Suzuki Dzire',
        type: 'Sedan',
        currentOdometer: 10000,
        status: 'Available'
      },
      { upsert: true, new: true }
    );

    console.log('Vehicle seeded successfully:', vehicle.regNo);
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
