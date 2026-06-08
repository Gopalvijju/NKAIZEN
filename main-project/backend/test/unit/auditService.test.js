'use strict';

const mockAuditLogCreate = jest.fn();

jest.mock('../../src/database/postgres.models', () => ({
  AuditLog: { create: mockAuditLogCreate },
  PayrollRegister: {},
  Invoice: {},
  ComplianceFiling: {}
}));

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn()
}));

const auditService = require('../../src/services/auditService');
const logger = require('../../src/utils/logger');

describe('AuditService.record', () => {
  const sampleData = {
    orgId: 'ORG-001',
    userId: 'USR-123',
    action: 'UPDATE_PAYROLL',
    module: 'FINANCE',
    details: { amount: 5000, employeeId: 'EMP-001' },
    ip: '192.168.1.1'
  };

  afterEach(() => jest.clearAllMocks());

  it('creates an audit log entry with correct fields', async () => {
    mockAuditLogCreate.mockResolvedValue({});

    await auditService.record(sampleData);

    expect(mockAuditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId: 'ORG-001',
        userId: 'USR-123',
        action: 'UPDATE_PAYROLL',
        module: 'FINANCE',
        ipAddress: '192.168.1.1'
      })
    );
  });

  it('JSON-serializes object details into afterValue', async () => {
    mockAuditLogCreate.mockResolvedValue({});

    await auditService.record(sampleData);

    const call = mockAuditLogCreate.mock.calls[0][0];
    expect(call.afterValue).toBe(JSON.stringify(sampleData.details));
  });

  it('stores string details directly in afterValue without double-encoding', async () => {
    mockAuditLogCreate.mockResolvedValue({});

    await auditService.record({ ...sampleData, details: 'plain string detail' });

    const call = mockAuditLogCreate.mock.calls[0][0];
    expect(call.afterValue).toBe('plain string detail');
  });

  it('logs success message after recording', async () => {
    mockAuditLogCreate.mockResolvedValue({});

    await auditService.record(sampleData);

    expect(logger.info).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE_PAYROLL')
    );
  });

  it('swallows errors and logs them (does not throw)', async () => {
    mockAuditLogCreate.mockRejectedValue(new Error('DB timeout'));

    await expect(auditService.record(sampleData)).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith(
      'Failed to record audit log:',
      expect.any(Error)
    );
  });
});
