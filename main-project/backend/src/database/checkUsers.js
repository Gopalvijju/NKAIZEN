require('dotenv').config();
const { connectMongo } = require('../config/mongodb');
const User = require('../models/User.model');

async function checkUsers() {
  await connectMongo();
  const users = await User.find({ email: /@nkaizen.com/ });
  console.log('Users found:', users.length);
  for (const u of users) {
    const passMatch = await u.comparePassword('Admin@123') || 
                      await u.comparePassword('HR@123') || 
                      await u.comparePassword('Sales@123') || 
                      await u.comparePassword('User@123') ||
                      await u.comparePassword('Google123');
    console.log(`Email: ${u.email}, Role: ${u.role}, Org: ${u.orgId}, PassMatch: ${passMatch}`);
  }
  process.exit(0);
}
checkUsers();
