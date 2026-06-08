require('dotenv').config();
const mongoose = require('mongoose');
const Organization = require('../models/Organization.model');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const defaultOrg = {
      orgId: 'ORG-001',
      name: 'NKAIZEN Default Corp',
      slug: 'nkaizen-default',
      domain: 'nkaizen.com',
      contact: {
        email: 'info@nkaizen.com',
        phone: '+91 99999 88888'
      },
      settings: {
        branding: {
          primaryColor: '#085041', // Dark Green
          secondaryColor: '#0f6e56', // Teal
          accentColor: '#f59e0b' // Gold
        },
        currency: 'INR',
        timezone: 'Asia/Kolkata'
      }
    };

    await Organization.findOneAndUpdate(
      { orgId: defaultOrg.orgId },
      defaultOrg,
      { upsert: true, new: true }
    );

    console.log('Default organization seeded successfully');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
