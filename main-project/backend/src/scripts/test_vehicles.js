require('dotenv').config();
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle.model');
const VehicleLog = require('../models/VehicleLog.model');

async function test() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';
    const vehicle = await Vehicle.findOne({ regNo: 'KA-01-MJ-1234' });
    
    if (!vehicle) throw new Error('Vehicle not found');

    console.log('\n--- Recording a Trip ---');
    const startOdo = vehicle.currentOdometer;
    const endOdo = startOdo + 150; // 150km trip

    const tripLog = await VehicleLog.create({
      orgId,
      vehicleId: vehicle._id,
      type: 'trip',
      trip: {
        startOdometer: startOdo,
        endOdometer: endOdo,
        distanceKm: 150,
        startLocation: 'Bangalore Office',
        endLocation: 'Mysore Site',
        purpose: 'Site Inspection',
        startTime: new Date()
      }
    });
    console.log(`Trip recorded: ${tripLog.trip.distanceKm}km`);

    // Update vehicle odo
    vehicle.currentOdometer = endOdo;
    await vehicle.save();

    console.log('\n--- Recording Fuel ---');
    const fuelLog = await VehicleLog.create({
      orgId,
      vehicleId: vehicle._id,
      type: 'fuel',
      fuel: {
        quantityLitres: 12.5,
        cost: 1200,
        odometerReading: endOdo,
        stationName: 'Shell JP Nagar'
      }
    });
    console.log(`Fuel recorded: ${fuelLog.fuel.quantityLitres}L at cost ${fuelLog.fuel.cost}`);

    // Calculate efficiency
    const efficiency = 150 / 12.5;
    console.log(`\nEstimated Fuel Efficiency: ${efficiency.toFixed(2)} Kmpl`);

    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

test();
