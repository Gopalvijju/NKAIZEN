#!/usr/bin/env node
require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) { console.log('❌ MONGO_URI not set'); process.exit(1); }
  // Redact the password for display
  const safe = uri.replace(/(:)([^@:]+)(@)/, '$1***$3');
  console.log(`Connecting to: ${safe}`);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    const admin = mongoose.connection.db.admin();
    const ping = await admin.ping();
    const stats = await mongoose.connection.db.stats();
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('✅ MongoDB connected');
    console.log(`   Database: ${mongoose.connection.name}`);
    console.log(`   Ping:     ${JSON.stringify(ping)}`);
    console.log(`   Collections: ${collections.length}`);
    console.log(`   Documents:   ${stats.objects}`);
    console.log(`   Size:        ${(stats.dataSize/1024/1024).toFixed(2)} MB`);
    await mongoose.disconnect();
  } catch (err) {
    console.log(`❌ MongoDB connection FAILED: ${err.message}`);
    process.exit(2);
  }
})();
