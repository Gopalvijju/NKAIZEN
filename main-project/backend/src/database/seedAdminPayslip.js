require('dotenv').config();
const { connectMongo } = require('../config/mongodb');
const { PayrollRegister } = require('../database/postgres.models');
const User = require('../models/User.model');
const Employee = require('../models/Employee.model');
const logger = require('../utils/logger');
const moment = require('moment');

async function seedAdminPayslip() {
  try {
    await connectMongo();
    
    const adminEmail = 'admin@nkaizen.com';
    const orgId = 'ORG-001';
    
    let user = await User.findOne({ email: adminEmail, orgId });
    if (!user) {
      logger.error('Admin user not found. Please run createRoleUsers.js first.');
      process.exit(1);
    }
    
    // 1. Create Employee for Admin
    let emp = await Employee.findOne({ email: adminEmail, orgId });
    if (!emp) {
      emp = await Employee.create({
        orgId,
        empCode: 'EMP-ADM-001',
        name: 'Platform Administrator',
        email: adminEmail,
        phone: '9999999999',
        designation: 'System Administrator',
        division: 'Both',
        sector: 'IT',
        grade: 'A',
        employmentType: 'permanent',
        joiningDate: new Date('2024-01-01'),
        status: 'active',
        basic: 50000,
        ctc: 1200000,
        pfApplicable: true,
        esiApplicable: true,
        ptApplicable: true
      });
      logger.info('Created Employee record for Admin');
    }
    
    // 2. Link User to Employee
    user.employeeId = emp._id;
    await user.save();
    logger.info('Linked User to Employee');
    
    // 3. Create Payslip for last month
    const month = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
    const existingPayslip = await PayrollRegister.findOne({
      where: {
        orgId,
        employeeId: emp._id.toString(),
        payrollMonth: month
      }
    });
    
    if (!existingPayslip) {
      const record = {
        orgId,
        payrollMonth: month,
        employeeId: emp._id.toString(),
        empCode: emp.empCode,
        empName: emp.name,
        division: emp.division,
        sector: emp.sector,
        designation: emp.designation,
        workingDays: 30,
        presentDays: 30,
        paidDays: 30,
        lopDays: 0,
        basic: 50000,
        hra: 20000,
        da: 5000,
        conveyance: 1600,
        medical: 1250,
        specialAllowance: 15000,
        grossEarnings: 92850,
        pfEmployee: 1800,
        esiEmployee: 0,
        professionalTax: 200,
        tds: 5000,
        totalDeductions: 7000,
        netPay: 85850,
        status: 'approved'
      };
      
      await PayrollRegister.create(record);
      logger.info(`Created Payslip for ${month}`);
    } else {
      logger.info(`Payslip already exists for ${month}`);
    }
    
    logger.info('Seeding complete.');
    process.exit(0);
  } catch (err) {
    logger.error('Seeding failed:', err);
    process.exit(1);
  }
}

seedAdminPayslip();
