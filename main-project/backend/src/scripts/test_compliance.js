require('dotenv').config();
const mongoose = require('mongoose');
const complianceService = require('../services/complianceService');
const Employee = require('../models/Employee.model');
const moment = require('moment');

async function test() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';
    
    // Create an employee with an expiring document
    await Employee.findOneAndUpdate(
      { empCode: 'COMP-001' },
      {
        orgId,
        empCode: 'COMP-001',
        name: 'Compliance Test User',
        phone: '9991112223',
        designation: 'Driver',
        division: 'NonIT',
        sector: 'Transport',
        grade: 'A',
        employmentType: 'permanent',
        joiningDate: new Date(),
        documents: [{
          type: 'driving_license',
          number: 'DL12345',
          expiryDate: moment().add(15, 'days').toDate() // Expiring soon
        }]
      },
      { upsert: true }
    );

    console.log('\n--- Running Compliance Scan (30 days) ---');
    const alerts = await complianceService.getExpiringDocuments(orgId, 30);
    
    console.log(`Found ${alerts.employees.length} expiring employee documents:`);
    alerts.employees.forEach(a => {
      console.log(` - ${a.name}: ${a.docType} expires in ${a.daysLeft} days`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

test();
