require('dotenv').config();
const { connectMongo } = require('../config/mongodb');
const Employee = require('../models/Employee.model');
const Site = require('../models/Site.model');
const payrollEngine = require('../services/payrollEngine');
const logger = require('../utils/logger');
const moment = require('moment');

async function stressTest() {
  try {
    logger.info('Starting Payroll Stress Test...');
    await connectMongo();

    const orgId = 'ORG-STRESS-TEST';
    const month = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');

    // 1. Create a dummy site
    const site = await Site.findOneAndUpdate(
      { orgId, siteCode: 'SITE-STRESS' },
      {
        orgId,
        siteName: 'Stress Test Facility',
        siteCode: 'SITE-STRESS',
        division: 'NonIT',
        sector: 'Security',
        sanctionedStrength: 20,
        status: 'active'
      },
      { upsert: true, new: true }
    );

    // 2. Create 10,000 employees using bulkWrite
    const targetCount = 10000;
    logger.info(`Seeding ${targetCount} employees (Bulk)...`);
    
    const batchSize = 1000;
    for (let i = 0; i < targetCount; i += batchSize) {
      const ops = [];
      const currentBatchEnd = Math.min(i + batchSize, targetCount);
      
      for (let j = i + 1; j <= currentBatchEnd; j++) {
        const empCode = `EMP-STRESS-${String(j).padStart(5, '0')}`;
        ops.push({
          updateOne: {
            filter: { orgId, empCode },
            update: {
              $set: {
                orgId,
                empCode,
                name: `Stress Test Employee ${j}`,
                designation: 'Security Guard',
                division: 'NonIT',
                sector: 'Security',
                grade: 'unskilled',
                employmentType: 'permanent',
                joiningDate: new Date('2024-01-01'),
                status: 'active',
                siteId: site._id,
                basic: 12000 + (j % 1000), // Variable basic
                ctc: 180000,
                pfApplicable: true,
                esiApplicable: true,
                ptApplicable: true
              }
            },
            upsert: true
          }
        });
      }
      await Employee.bulkWrite(ops);
      logger.info(`Seeded ${currentBatchEnd}/${targetCount}...`);
    }

    // 3. Run Payroll for all employees
    logger.info(`Running payroll engine for ${targetCount} employees...`);
    const startTime = Date.now();
    const results = await payrollEngine.runPayroll(orgId, month, 'Both', 'STRESS-TEST-ADMIN');
    const duration = (Date.now() - startTime) / 1000;

    logger.info(`Payroll processing for ${targetCount} employees took ${duration} seconds.`);
    logger.info('Results:', results);
    
    // 4. Verify results
    const summary = await payrollEngine.getPayrollSummary(orgId, month);
    logger.info('Payroll Summary:', summary);

    logger.info('Stress Test Completed Successfully.');
    process.exit(0);
  } catch (err) {
    logger.error('Stress test failed:', err);
    process.exit(1);
  }
}

stressTest();
