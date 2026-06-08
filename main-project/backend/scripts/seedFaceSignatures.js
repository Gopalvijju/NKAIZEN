const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const FaceSignature = require('../src/models/FaceSignature.model');
const Employee = require('../src/models/Employee.model');

async function makeRandomDescriptor() {
  const arr = new Array(128);
  for (let i = 0; i < 128; i++) arr[i] = (Math.random() * 2 - 1);
  return arr;
}

async function run() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/nkaizen_crm';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB:', uri);

    let e1 = await Employee.findOne({ empCode: 'SEED001' });
    if (!e1) {
      e1 = await Employee.create({ orgId: 'ORG-001', empCode: 'SEED001', name: 'Seed User One', phone: '0000000001', designation: 'Tester', division: 'NonIT', sector: 'Security', employmentType: 'permanent', joiningDate: new Date() });
      console.log('Created employee', e1.empCode);
    }

    let e2 = await Employee.findOne({ empCode: 'SEED002' });
    if (!e2) {
      e2 = await Employee.create({ orgId: 'ORG-001', empCode: 'SEED002', name: 'Seed User Two', phone: '0000000002', designation: 'Tester', division: 'IT', sector: 'Software', employmentType: 'permanent', joiningDate: new Date() });
      console.log('Created employee', e2.empCode);
    }

    // Ensure FaceSignature document exists for each
    let doc1 = await FaceSignature.findOne({ orgId: 'ORG-001', employeeId: e1._id });
    if (!doc1) doc1 = await FaceSignature.create({ orgId: 'ORG-001', employeeId: e1._id, descriptors: [] });
    let doc2 = await FaceSignature.findOne({ orgId: 'ORG-001', employeeId: e2._id });
    if (!doc2) doc2 = await FaceSignature.create({ orgId: 'ORG-001', employeeId: e2._id, descriptors: [] });

    // Add one random descriptor for each
    const d1 = await makeRandomDescriptor();
    doc1.descriptors.push({ label: 'seed-1', descriptor: d1 });
    await doc1.save();
    console.log('Seeded descriptor for', e1.empCode);

    const d2 = await makeRandomDescriptor();
    doc2.descriptors.push({ label: 'seed-1', descriptor: d2 });
    await doc2.save();
    console.log('Seeded descriptor for', e2.empCode);

    await mongoose.disconnect();
    console.log('Seeding complete.');
  } catch (err) {
    console.error('Seeding failed:', err);
    try { await mongoose.disconnect(); } catch (e) { console.error(e); }
    process.exit(1);
  }
}

run();
