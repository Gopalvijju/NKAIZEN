const complianceService = require('../../src/services/complianceService');
const Employee = require('../../src/models/Employee.model');
const Vehicle = require('../../src/models/Vehicle.model');
const Attendance = require('../../src/models/Attendance.model');
const { PayrollRegister } = require('../../src/database/postgres.models');
const moment = require('moment');
const ExcelJS = require('exceljs');

jest.mock('../../src/models/Employee.model', () => ({
  find: jest.fn(),
  findById: jest.fn()
}));
jest.mock('../../src/models/Vehicle.model', () => ({
  find: jest.fn()
}));
jest.mock('../../src/models/Attendance.model', () => ({
  find: jest.fn()
}));
jest.mock('../../src/database/postgres.models', () => ({
  PayrollRegister: {
    findAll: jest.fn()
  }
}));

describe('ComplianceService unit tests', () => {
  const orgId = 'ORG-001';

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getExpiringDocuments', () => {
    test('should identify expiring employee documents', async () => {
      const expiry = moment().add(10, 'days').toDate();
      
      Employee.find.mockResolvedValue([{
        _id: 'emp1',
        name: 'John Doe',
        empCode: 'E1',
        documents: [{ type: 'Aadhaar', expiryDate: expiry }]
      }]);
      
      Vehicle.find.mockResolvedValue([]);

      const results = await complianceService.getExpiringDocuments(orgId, 30);
      
      expect(results.employees).toHaveLength(1);
      expect(results.employees[0].docType).toBe('Aadhaar');
    });

    test('should identify expiring vehicle insurance and overdue service', async () => {
      const expiry = moment().add(10, 'days').toDate();
      const lastService = moment().subtract(7, 'months').toDate();
      
      Employee.find.mockResolvedValue([]);
      Vehicle.find.mockResolvedValue([{
        _id: 'veh1',
        regNo: 'MH01AB1234',
        insuranceExpiry: expiry,
        lastServiceDate: lastService
      }]);

      const results = await complianceService.getExpiringDocuments(orgId, 30);
      
      expect(results.vehicles).toHaveLength(2); // One for insurance, one for service
      expect(results.vehicles.some(v => v.type === 'Insurance')).toBe(true);
      expect(results.vehicles.some(v => v.type === 'Maintenance Service')).toBe(true);
    });
  });

  describe('generateMusterRoll', () => {
    test('should create a workbook with attendance data', async () => {
      const month = '2026-05-01';
      const siteId = 'SITE-1';
      
      Employee.find.mockResolvedValue([
        { _id: 'emp1', empCode: 'E1', name: 'Alice', status: 'active' }
      ]);
      
      Attendance.find.mockResolvedValue([
        { employeeId: 'emp1', date: new Date('2026-05-01'), status: 'present' }
      ]);

      const workbook = await complianceService.generateMusterRoll(orgId, siteId, month);
      
      expect(workbook).toBeInstanceOf(ExcelJS.Workbook);
      const sheet = workbook.getWorksheet(1);
      expect(sheet.name).toContain('Muster Roll');
      // Basic check that Alice is in the sheet
      let found = false;
      sheet.eachRow((row) => {
        if (row.values.includes('Alice')) found = true;
      });
      expect(found).toBe(true);
    });
  });

  describe('generateWageRegister', () => {
    test('should create a workbook with payroll data', async () => {
      const month = '2026-05-01';
      const siteId = 'SITE-1';
      
      PayrollRegister.findAll.mockResolvedValue([
        { empCode: 'E1', name: 'Alice', basic: 10000, hra: 4000, pf: 1200, esi: 75, grossPay: 15000, totalDeductions: 1275, netPay: 13725 }
      ]);

      const workbook = await complianceService.generateWageRegister(orgId, siteId, month);
      
      expect(workbook).toBeInstanceOf(ExcelJS.Workbook);
      const sheet = workbook.getWorksheet(1);
      expect(sheet.name).toBe('Wage Register');
      
      let found = false;
      sheet.eachRow((row) => {
        if (row.values.includes('Alice')) found = true;
      });
      expect(found).toBe(true);
    });
  });
});
