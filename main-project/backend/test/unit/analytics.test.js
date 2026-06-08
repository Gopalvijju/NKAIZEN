const analyticsService = require('../../src/services/analyticsService');
const Employee = require('../../src/models/Employee.model');
const Attendance = require('../../src/models/Attendance.model');
const moment = require('moment');
const mongoose = require('mongoose');

jest.mock('../../src/models/Employee.model');
jest.mock('../../src/models/Attendance.model');

describe('AnalyticsService Unit Tests', () => {
  const orgId = 'ORG-001';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should identify High Risk employees based on absenteeism', async () => {
    const mockEmployee = {
      _id: new mongoose.Types.ObjectId(),
      empCode: 'E001',
      name: 'John Doe',
      designation: 'Security Guard',
      sector: 'Security',
      joiningDate: moment().subtract(1, 'year').toDate(),
      status: 'active'
    };

    Employee.find.mockResolvedValue([mockEmployee]);
    
    // Mock 4 absences in the last 30 days
    Attendance.find.mockResolvedValue([
      { status: 'absent' }, { status: 'absent' }, { status: 'absent' }, { status: 'absent' }
    ]);

    const results = await analyticsService.getAttritionRisk(orgId);

    expect(results).toHaveLength(1);
    expect(results[0].riskScore).toBeGreaterThanOrEqual(55); // 40 (absenteeism) + 15 (high churn sector)
    expect(results[0].level).toBe('High');
    expect(results[0].factors).toContain('High absenteeism (3+ days in 30 days)');
  });

  test('should identify Low Risk employees with good attendance and stable tenure', async () => {
    const mockEmployee = {
      _id: new mongoose.Types.ObjectId(),
      empCode: 'E002',
      name: 'Jane Smith',
      designation: 'IT Engineer',
      sector: 'IT',
      joiningDate: moment().subtract(1, 'year').toDate(),
      status: 'active'
    };

    Employee.find.mockResolvedValue([mockEmployee]);
    Attendance.find.mockResolvedValue([{ status: 'present' }]);

    const results = await analyticsService.getAttritionRisk(orgId);

    // Should have 0 risk score factors
    expect(results).toHaveLength(0);
  });

  test('should flag early tenure risk (< 3 months)', async () => {
    const mockEmployee = {
      _id: new mongoose.Types.ObjectId(),
      empCode: 'E003',
      name: 'New Joiner',
      designation: 'Office Staff',
      sector: 'Office',
      joiningDate: moment().subtract(1, 'month').toDate(),
      status: 'active'
    };

    Employee.find.mockResolvedValue([mockEmployee]);
    Attendance.find.mockResolvedValue([{ status: 'present' }]);

    const results = await analyticsService.getAttritionRisk(orgId);

    expect(results).toHaveLength(1);
    expect(results[0].riskScore).toBe(25);
    expect(results[0].factors).toContain('Early tenure risk (< 3 months)');
  });
});
