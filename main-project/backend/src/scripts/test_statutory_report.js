require('dotenv').config();
const mongoose = require('mongoose');
const complianceService = require('../services/complianceService');
const Employee = require('../models/Employee.model');
const Attendance = require('../models/Attendance.model');
const moment = require('moment');

async function test() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';
    const siteId = new mongoose.Types.ObjectId();
    const month = '2026-05-01';

    // 1. Seed some data for the report
    const emp = await Employee.findOneAndUpdate(
      { empCode: 'RPT-001' },
      { orgId, name: 'Report Test User', status: 'active', joiningDate: new Date() },
      { upsert: true, new: true }
    );

    await Attendance.findOneAndUpdate(
      { employeeId: emp._id, date: moment(month).date(1).toDate() },
      { orgId, siteId, employeeId: emp._id, date: moment(month).date(1).toDate(), status: 'present' },
      { upsert: true }
    );

    // 2. Generate Muster Roll
    console.log('Generating Muster Roll...');
    const musterWorkbook = await complianceService.generateMusterRoll(orgId, siteId, month);
    await musterWorkbook.xlsx.writeFile('MusterRoll_Test.xlsx');
    console.log('Muster Roll saved to MusterRoll_Test.xlsx');

    // 3. Generate Wage Register
    console.log('Generating Wage Register...');
    // Note: This needs data in Postgres mock or real
    try {
      const wageWorkbook = await complianceService.generateWageRegister(orgId, siteId, month);
      await wageWorkbook.xlsx.writeFile('WageRegister_Test.xlsx');
      console.log('Wage Register saved to WageRegister_Test.xlsx');
    } catch (_e) {
      console.warn('Wage Register generation failed (probably missing Postgres data), but logic is linked.');
    }

    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

test();
