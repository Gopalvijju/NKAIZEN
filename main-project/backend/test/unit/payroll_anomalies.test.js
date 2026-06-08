const analyticsService = require('../../src/services/analyticsService');
const { PayrollRegister } = require('../../src/database/postgres.models');
const moment = require('moment');

jest.mock('../../src/database/postgres.models', () => ({
  PayrollRegister: {
    findAll: jest.fn()
  }
}));

describe('Payroll Anomaly Detection Unit Tests', () => {
  const orgId = 'ORG-001';
  const month = '2026-05-01';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should detect high variance (> 20%) in salary', async () => {
    // Current month: 75k, Previous month: 50k (50% increase)
    PayrollRegister.findAll.mockImplementation(({ where }) => {
      if (where.month.getTime() === moment(month).startOf('month').toDate().getTime()) {
        return Promise.resolve([{ employeeId: 'e2', empCode: 'E002', name: 'Jane Smith', netPay: 75000 }]);
      }
      return Promise.resolve([{ employeeId: 'e2', netPay: 50000 }]);
    });

    const anomalies = await analyticsService.getPayrollAnomalies(orgId, month);

    expect(anomalies).toHaveLength(1);
    expect(anomalies[0].variance).toBe('50.0%');
    expect(anomalies[0].severity).toBe('High');
    expect(anomalies[0].reason).toBe('Sudden increase in pay');
  });

  test('should flag new joiners with high initial pay (> 1L)', async () => {
    PayrollRegister.findAll.mockImplementation(({ where }) => {
      if (where.month.getTime() === moment(month).startOf('month').toDate().getTime()) {
        return Promise.resolve([{ employeeId: 'e3', empCode: 'E003', name: 'Elite Guard', netPay: 120000 }]);
      }
      return Promise.resolve([]); // No previous record
    });

    const anomalies = await analyticsService.getPayrollAnomalies(orgId, month);

    expect(anomalies).toHaveLength(1);
    expect(anomalies[0].reason).toBe('First pay check exceeds 1L');
    expect(anomalies[0].severity).toBe('Medium');
  });
});
