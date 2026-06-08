require('dotenv').config();
const { connectMongo } = require('../config/mongodb');
const User = require('../models/User.model');
const logger = require('../utils/logger');

async function createRoleUsers() {
  try {
    logger.info('Connecting to MongoDB to create role users...');
    await connectMongo();

    const orgId = 'ORG-001';
    const users = [
      {
        name: 'Platform Administrator',
        email: 'admin@nkaizen.com',
        password: 'Admin@123',
        role: 'super_admin',
        division: 'Both'
      },
      {
        name: 'HR Manager',
        email: 'hr_mgr@nkaizen.com',
        password: 'HR@123',
        role: 'hr_mgr',
        division: 'Both'
      },
      {
        name: 'Sales Director',
        email: 'sales_mgr@nkaizen.com',
        password: 'Sales@123',
        role: 'sales_mgr',
        division: 'Both'
      },
      {
        name: 'John Employee',
        email: 'employee@nkaizen.com',
        password: 'User@123',
        role: 'employee',
        division: 'NonIT'
      }
    ];

    for (const u of users) {
      const email = u.email.trim().toLowerCase();
      const passwordHash = await User.hashPassword(u.password.trim());
      await User.findOneAndUpdate(
        { email, orgId },
        {
          orgId,
          name: u.name,
          email,
          passwordHash,
          role: u.role,
          division: u.division,
          isActive: true
        },
        { upsert: true, new: true }
      );
      logger.info(`User [${u.role}] created/updated: ${email}`);
    }

    logger.info('All role users created successfully.');
    process.exit(0);
  } catch (error) {
    logger.error('User creation failed:', error);
    process.exit(1);
  }
}

createRoleUsers();
