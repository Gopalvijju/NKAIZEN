require('dotenv').config();
const { connectMongo } = require('../config/mongodb');
const User = require('../models/User.model');
const logger = require('../utils/logger');

async function seedAdmin() {
  try {
    logger.info('Connecting to MongoDB for seeding...');
    await connectMongo();

    const orgs = ['ORG-001', 'ORG-002'];
    const adminEmail = 'master_admin@nkaizen.com';
    const passwordHash = await User.hashPassword('Google123');

    for (const orgId of orgs) {
      const existing = await User.findOne({ email: adminEmail, orgId });
      if (existing) {
        logger.info(`Master Admin already exists for ${orgId}. Updating password.`);
        existing.passwordHash = passwordHash;
        await existing.save();
      } else {
        await User.create({
          orgId,
          name: 'Core Platform Master',
          email: adminEmail,
          passwordHash,
          role: 'master',
          division: 'Both',
          sector: 'All',
          isActive: true,
          permissions: ['*']
        });
        logger.info(`Core Master Admin created for ${orgId}`);
      }
    }

    logger.info('Credentials:');
    logger.info('Username: master_admin');
    logger.info('Password: Google123');

    process.exit(0);
  } catch (error) {
    logger.error('Admin seeding failed:', error);
    process.exit(1);
  }
}

seedAdmin();
