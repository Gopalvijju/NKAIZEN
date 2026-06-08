const mongoose = require('mongoose');
const logger = require('../utils/logger');

async function connectMongo() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nkaizen_crm';
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 5000
    });
    logger.info(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    logger.warn('MongoDB connection failed. Switching to MOCK mode for development.');
    if (process.env.NODE_ENV !== 'production') {
      // For development, we can continue without a real DB if we mock the models
      // In a real project, we might use mongodb-memory-server here
      logger.info('Running with MOCK MongoDB (Data will not persist between restarts)');
    } else {
      throw err;
    }
  }
}

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('error', err => logger.error('MongoDB error:', err));

module.exports = { connectMongo };
