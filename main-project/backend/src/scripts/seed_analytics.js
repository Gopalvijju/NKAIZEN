require('dotenv').config();
const mongoose = require('mongoose');
const Employee = require('../models/Employee.model');
const Attendance = require('../models/Attendance.model');
const moment = require('moment');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const orgId = 'ORG-001';

    // 1. Create a High Risk Employee (Absenteeism)
    const emp1 = await Employee.findOneAndUpdate(
      { empCode: 'RISK-001' },
      {
        orgId,
        empCode: 'RISK-001',
        name: 'John Risk',
        phone: '9998887771',
        designation: 'Security Guard',
        division: 'NonIT',
        sector: 'Security',
        grade: 'C',
        employmentType: 'contractual',
        joiningDate: moment().subtract(1, 'year').toDate(),
        status: 'active'
      },
      { upsert: true, new: true }
    );

    // Add 4 absences in the last month
    const absences = [5, 12, 18, 25].map(day => ({
      orgId,
      employeeId: emp1._id,
      date: moment().subtract(day, 'days').startOf('day').toDate(),
      status: 'absent'
    }));
    await Attendance.deleteMany({ employeeId: emp1._id });
    await Attendance.insertMany(absences);

    // 2. Create a Medium Risk Employee (New Joiner)
    await Employee.findOneAndUpdate(
      { empCode: 'RISK-002' },
      {
        orgId,
        empCode: 'RISK-002',
        name: 'Jane New',
        phone: '9998887772',
        designation: 'Office Staff',
        division: 'NonIT',
        sector: 'Office',
        grade: 'B',
        employmentType: 'permanent',
        joiningDate: moment().subtract(2, 'months').toDate(),
        status: 'active'
      },
      { upsert: true, new: true }
    );

    console.log('Analytics seed data created successfully');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
