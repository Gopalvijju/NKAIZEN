require('dotenv').config();
const { connectPostgres } = require('../config/postgres');
const { PayrollRegister } = require('./postgres.models');
const logger = require('../utils/logger');

async function seedDatabase() {
  try {
    logger.info('Starting PostgreSQL seeding...');
    await connectPostgres();

    // Example mock data
    await PayrollRegister.bulkCreate([
      {
        orgId: 'ORG-001',
        payrollMonth: '2026-05-01',
        employeeId: 'EMP-001',
        empCode: 'EMP-0001',
        empName: 'Admin User',
        division: 'IT',
        sector: 'IT Services',
        status: 'approved',
        basic: 40000,
        hra: 16000,
        grossEarnings: 80000,
        netPay: 72000
      }
    ]);

    logger.info('Database seeding completed.');
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
