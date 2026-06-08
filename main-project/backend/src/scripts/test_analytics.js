require('dotenv').config();
const mongoose = require('mongoose');
const analyticsService = require('../services/analyticsService');

async function test() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';
    console.log('\n--- Running Attrition Risk Analysis ---');
    const results = await analyticsService.getAttritionRisk(orgId);
    
    console.log(`Found ${results.length} employees with risk factors:\n`);
    results.forEach(res => {
      console.log(`[${res.level}] ${res.name} (${res.empCode})`);
      console.log(`  Score: ${res.riskScore}%`);
      console.log(`  Factors: ${res.factors.join(', ')}`);
      console.log('-----------------------------------');
    });

    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

test();
