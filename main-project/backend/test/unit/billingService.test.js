'use strict';

const billingService = require('../../src/services/billingService');
const Site = require('../../src/models/Site.model');
const Attendance = require('../../src/models/Attendance.model');

jest.mock('../../src/models/Site.model');
jest.mock('../../src/models/Attendance.model');

describe('BillingService.calculateSlaDeductions', () => {
  const orgId = 'ORG-001';
  const siteId = 'SITE-001';
  const month = '2026-04-01';

  afterEach(() => jest.clearAllMocks());

  it('returns zero deduction when site is not found', async () => {
    Site.findById.mockResolvedValue(null);
    Attendance.find.mockResolvedValue([]);

    const result = await billingService.calculateSlaDeductions(orgId, siteId, month);

    expect(result).toEqual({ deduction: 0, reason: 'Site not found' });
  });

  it('returns compliance_met when absenteeism is at or below 5%', async () => {
    // April = 30 days, sanctionedStrength = 10 → 300 man-days
    // 5% threshold = 285 present days needed; give exactly 285
    Site.findById.mockResolvedValue({ sanctionedStrength: 10 });
    const present = Array.from({ length: 285 }, () => ({ status: 'present' }));
    const absent = Array.from({ length: 15 }, () => ({ status: 'absent' }));
    Attendance.find.mockResolvedValue([...present, ...absent]);

    const result = await billingService.calculateSlaDeductions(orgId, siteId, month);

    expect(result.status).toBe('compliance_met');
    expect(result.slaDeductionPercent).toBe('0.00%');
    expect(result.totalManDaysSanctioned).toBe(300);
    expect(result.actualPresentDays).toBe(285);
  });

  it('applies penalty when absenteeism exceeds 5%', async () => {
    // 300 man-days, only 255 present → absenteeism = 15% → penalty = 10%
    Site.findById.mockResolvedValue({ sanctionedStrength: 10 });
    const present = Array.from({ length: 255 }, () => ({ status: 'present' }));
    Attendance.find.mockResolvedValue(present);

    const result = await billingService.calculateSlaDeductions(orgId, siteId, month);

    expect(result.status).toBe('penalty_applied');
    expect(parseFloat(result.slaDeductionPercent)).toBeGreaterThan(0);
    expect(result.absenteeismRate).toMatch(/%$/);
  });

  it('handles site with zero sanctionedStrength gracefully', async () => {
    Site.findById.mockResolvedValue({ sanctionedStrength: 0 });
    Attendance.find.mockResolvedValue([]);

    // 0 sanctioned strength → NaN division; absenteeismRate will be NaN
    // The function should not throw
    await expect(
      billingService.calculateSlaDeductions(orgId, siteId, month)
    ).resolves.toBeDefined();
  });

  it('handles DB errors by propagating the exception', async () => {
    Site.findById.mockRejectedValue(new Error('DB connection failed'));
    Attendance.find.mockResolvedValue([]);

    await expect(
      billingService.calculateSlaDeductions(orgId, siteId, month)
    ).rejects.toThrow('DB connection failed');
  });
});
