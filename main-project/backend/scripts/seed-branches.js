// Run with: node scripts/seed-branches.js
require('dotenv').config();
const mongoose = require('mongoose');
const Organization = require('../src/models/Organization.model');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nkaizen');
  const result = await Organization.updateMany(
    { 'branches.0': { $exists: false } },
    {
      $set: {
        branches: [
          { name: 'Hyderabad HQ',   location: 'Hyderabad',  subscriptionActive: true },
          { name: 'Mumbai Office',  location: 'Mumbai',     subscriptionActive: true },
          { name: 'Karnataka Hub',  location: 'Karnataka',  subscriptionActive: true },
          { name: 'Delhi Office',   location: 'Delhi',      subscriptionActive: false },
          { name: 'Chennai Branch', location: 'Chennai',    subscriptionActive: false },
          { name: 'Pune Branch',    location: 'Pune',       subscriptionActive: false },
          { name: 'Punjab Branch',  location: 'Punjab',     subscriptionActive: false }
        ]
      }
    }
  );
  console.log(`Seeded branches for ${result.modifiedCount} org(s).`);
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
