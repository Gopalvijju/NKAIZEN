const analyticsService = require('../../src/services/analyticsService');
const Employee = require('../../src/models/Employee.model');
const Attendance = require('../../src/models/Attendance.model');
const { PayrollRegister } = require('../../src/database/postgres.models');
const moment = require('moment');
const mongoose = require('mongoose');

jest.mock('../../src/models/Employee.model');
jest.mock('../../src/models/Attendance.model');
jest.mock('../../src/database/postgres.models', () => ({
  PayrollRegister: {
    findAll: jest.fn()
  }
}));

describe('AnalyticsService Full Coverage Tests', () => {
  const orgId = 'ORG-001';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Attrition Risk Analysis', () => {
    test('should cover all risk factors (Attendance, Tenure, Sector)', async () => {
      const mockEmployees = [
        {
          _id: new mongoose.Types.ObjectId(),
          empCode: 'E1',
          name: 'Occasional Absentee',
          joiningDate: moment().subtract(1, 'year').toDate(),
          sector: 'Office',
          status: 'active'
        },
        {
          _id: new mongoose.Types.ObjectId(),
          empCode: 'E2',
          name: 'Stagnated Veteran',
          joiningDate: moment().subtract(4, 'years').toDate(),
          sector: 'Security', // High churn sector
          status: 'active'
        },
        {
          _id: new mongoose.Types.ObjectId(),
          empCode: 'E3',
          name: 'Critical Risk',
          joiningDate: moment().subtract(1, 'month').toDate(), // Early tenure
          sector: 'Facility', // High churn
          status: 'active'
        },
        {
          _id: new mongoose.Types.ObjectId(),
          empCode: 'E4',
          name: 'Medium Risk',
          joiningDate: moment().subtract(1, 'year').toDate(),
          sector: 'Office',
          status: 'active'
        }
      ];

      Employee.find.mockResolvedValue(mockEmployees);
      
      // Attendance mock
      Attendance.find.mockImplementation(({ employeeId }) => {
        if (employeeId === mockEmployees[0]._id) {
          return Promise.resolve([{ status: 'absent' }, { status: 'absent' }]); // Occasional absenteeism
        }
        if (employeeId === mockEmployees[2]._id) {
          return Promise.resolve(new Array(5).fill({ status: 'absent' })); // High absenteeism
        }
        return Promise.resolve([{ status: 'present' }]);
      });

      const results = await analyticsService.getAttritionRisk(orgId);

      // Verify Occasional Absentee (Medium)
      const r1 = results.find(r => r.empCode === 'E1');
      expect(r1.riskScore).toBe(20);
      expect(r1.level).toBe('Medium');

      // Verify Stagnated Veteran (Medium/High)
      const r2 = results.find(r => r.empCode === 'E2');
      expect(r2.riskScore).toBe(30);
      expect(r2.level).toBe('Medium');

      // Verify Critical Risk (Critical)
      const r3 = results.find(r => r.empCode === 'E3');
      expect(r3.riskScore).toBe(80);
      expect(r3.level).toBe('Critical');

      // Add a High Risk Case (Score 40-59)
      const mockHigh = {
        _id: new mongoose.Types.ObjectId(),
        empCode: 'E5',
        name: 'High Risk User',
        joiningDate: moment().subtract(1, 'year').toDate(),
        sector: 'Security', // +15
        status: 'active'
      };
      Employee.find.mockResolvedValue([...mockEmployees, mockHigh]);
      Attendance.find.mockImplementation(({ employeeId }) => {
        if (employeeId.toString() === mockHigh._id.toString()) {
          return Promise.resolve(new Array(3).fill({ status: 'present' }).concat([{ status: 'absent' }, { status: 'absent' }])); // +20
        }
        // ... previous implementation ...
        if (employeeId === mockEmployees[0]._id) return Promise.resolve([{ status: 'absent' }, { status: 'absent' }]);
        if (employeeId === mockEmployees[2]._id) return Promise.resolve(new Array(5).fill({ status: 'absent' }));
        return Promise.resolve([{ status: 'present' }]);
      });

      const results2 = await analyticsService.getAttritionRisk(orgId);
      const rHigh = results2.find(r => r.empCode === 'E5');
      expect(rHigh.riskScore).toBe(35); // 20 + 15 = 35 (Medium)
      
      // Let's adjust to get exactly 40+
      // New joiner (25) + High churn (15) = 40 (High)
      const mockHigh2 = {
        _id: new mongoose.Types.ObjectId(),
        empCode: 'E6',
        name: 'High Risk User 2',
        joiningDate: moment().subtract(1, 'month').toDate(), // +25
        sector: 'Security', // +15
        status: 'active'
      };
      Employee.find.mockResolvedValue([...mockEmployees, mockHigh2]);
      const results3 = await analyticsService.getAttritionRisk(orgId);
      const rHigh2 = results3.find(r => r.empCode === 'E6');
      expect(rHigh2.riskScore).toBe(40);
      expect(rHigh2.level).toBe('High');
    });
  });

  describe('Payroll Anomaly Detection', () => {
    test('should detect pay drops and critical increases', async () => {
      const month = '2026-05-01';
      const currentStart = moment(month).startOf('month').toDate();

      const currentRecords = [
        { employeeId: 'e1', empCode: 'E001', name: 'Drop User', netPay: 30000 },
        { employeeId: 'e2', empCode: 'E002', name: 'Critical Increase', netPay: 100000 },
        { employeeId: 'e3', empCode: 'E003', name: 'Elite Joiner', netPay: 120000 },
        { employeeId: 'e5', empCode: 'E005', name: 'Boundary User', netPay: 60000 }
      ];

      const prevRecords = [
        { employeeId: 'e1', netPay: 50000 }, // 40% drop
        { employeeId: 'e2', netPay: 40000 },  // 150% increase (Critical)
        { employeeId: 'e5', netPay: 50000 }   // 20% increase (Exact boundary)
      ];

      PayrollRegister.findAll.mockImplementation(({ where }) => {
        if (where.month.getTime() === currentStart.getTime()) {
          return Promise.resolve(currentRecords);
        }
        return Promise.resolve(prevRecords);
      });

      const anomalies = await analyticsService.getPayrollAnomalies(orgId, month);

      expect(anomalies).toHaveLength(3);

      const drop = anomalies.find(a => a.empCode === 'E001');
      expect(drop.reason).toBe('Significant drop in pay');

      const inc = anomalies.find(a => a.empCode === 'E002');
      expect(inc.severity).toBe('Critical');

      const joiner = anomalies.find(a => a.empCode === 'E003');
      expect(joiner.reason).toBe('First pay check exceeds 1L');
    });

    test('should ignore new joiners with low pay', async () => {
      const month = '2026-05-01';
      PayrollRegister.findAll.mockImplementation(({ where }) => {
        if (where.month.getTime() === moment(month).startOf('month').toDate().getTime()) {
          return Promise.resolve([{ employeeId: 'e4', empCode: 'E004', name: 'Normal Joiner', netPay: 30000 }]);
        }
        return Promise.resolve([]);
      });

      const anomalies = await analyticsService.getPayrollAnomalies(orgId, month);
      expect(anomalies).toHaveLength(0);
    });
  });
});
