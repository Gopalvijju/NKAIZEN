require('dotenv').config();
const { connectPostgres, sequelize } = require('./postgres');
const logger = require('../utils/logger');

async function runMigrations() {
  try {
    logger.info('Starting PostgreSQL migrations...');
    await connectPostgres();
    
    // Force sync will drop and recreate tables (use carefully in prod!)
    const isDev = process.env.NODE_ENV !== 'production';
    await sequelize.sync({ force: isDev, alter: true });
    
    logger.info('Migrations completed successfully.');
    process.exit(0);
  } catch (error) {
    logger.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
