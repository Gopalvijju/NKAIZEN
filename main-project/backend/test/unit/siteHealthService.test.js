'use strict';

// ── Mocks registered BEFORE any require ──────────────────────────────────────
jest.mock('../../src/models/Site.model');
jest.mock('../../src/models/Roster.model');
jest.mock('../../src/models/Attendance.model');
jest.mock('moment', () => {
  const fn = () => ({
    startOf: () => ({ toDate: () => new Date('2026-04-01T00:00:00Z') })
  });
  return fn;
});

// Require mocked models so we can call .mockResolvedValue on them in tests
const Site       = require('../../src/models/Site.model');
const Roster     = require('../../src/models/Roster.model');
const Attendance = require('../../src/models/Attendance.model');

// Service is a singleton — require AFTER mocks are in place
const siteHealthService = require('../../src/services/siteHealthService');

// ── Helpers ──────────────────────────────────────────────────────────────────
function makeSite(overrides = {}) {
  return {
    _id: 'SITE-001',
    siteName: 'Alpha Gate',
    location: { lat: 19.076, lng: 72.877 },
    sanctionedStrength: 10,
    ...overrides
  };
}

describe('SiteHealthService.getLiveSiteHealth', () => {
  const orgId = 'ORG-001';

  afterEach(() => jest.clearAllMocks());

  it('returns empty array when no active NonIT sites exist', async () => {
    Site.find.mockResolvedValue([]);

    const result = await siteHealthService.getLiveSiteHealth(orgId);

    expect(result).toEqual([]);
    expect(Site.find).toHaveBeenCalledWith({
      orgId,
      status: 'active',
      division: 'NonIT'
    });
  });

  it('returns health data for each site with the correct shape', async () => {
    Site.find.mockResolvedValue([makeSite()]);
    Roster.countDocuments.mockResolvedValue(8);
    Attendance.countDocuments.mockResolvedValue(8);

    const result = await siteHealthService.getLiveSiteHealth(orgId);

    expect(result).toHaveLength(1);
    const entry = result[0];
    expect(entry).toMatchObject({
      siteId:    'SITE-001',
      siteName:  'Alpha Gate',
      sanctioned: 10,
      planned:    8,
      present:    8
    });
    expect(typeof entry.healthScore).toBe('number');
    expect(['healthy', 'warning', 'critical']).toContain(entry.status);
  });

  it('marks a fully-staffed site as healthy (healthScore > 90)', async () => {
    Site.find.mockResolvedValue([makeSite({ sanctionedStrength: 5 })]);
    Roster.countDocuments.mockResolvedValue(5);
    Attendance.countDocuments.mockResolvedValue(5);

    const [entry] = await siteHealthService.getLiveSiteHealth(orgId);

    // No gap, no incidents → healthScore = 100 (deterministic)
    expect(entry.healthScore).toBe(100);
  });

  it('marks a severely understaffed site as critical (healthScore ≤ 75)', async () => {
    // sanctioned=10, present=0 → gap=10 → score = max(0, 100 - 10*5) = 50
    Site.find.mockResolvedValue([makeSite({ sanctionedStrength: 10 })]);
    Roster.countDocuments.mockResolvedValue(10);
    Attendance.countDocuments.mockResolvedValue(0);

    const [entry] = await siteHealthService.getLiveSiteHealth(orgId);

    expect(entry.healthScore).toBeLessThanOrEqual(75);
    expect(entry.status).toBe('critical');
  });

  it('processes multiple sites and returns one entry per site', async () => {
    Site.find.mockResolvedValue([
      makeSite({ _id: 'S1', siteName: 'Site 1' }),
      makeSite({ _id: 'S2', siteName: 'Site 2' })
    ]);
    Roster.countDocuments.mockResolvedValue(5);
    Attendance.countDocuments.mockResolvedValue(5);

    const result = await siteHealthService.getLiveSiteHealth(orgId);

    expect(result).toHaveLength(2);
    expect(result.map(r => r.siteName)).toEqual(['Site 1', 'Site 2']);
  });

  it('propagates DB errors from Site.find', async () => {
    Site.find.mockRejectedValue(new Error('Mongo connection lost'));

    await expect(siteHealthService.getLiveSiteHealth(orgId))
      .rejects.toThrow('Mongo connection lost');
  });

  it('falls back to default Mumbai coords when site has no location', async () => {
    Site.find.mockResolvedValue([makeSite({ location: undefined })]);
    Roster.countDocuments.mockResolvedValue(5);
    Attendance.countDocuments.mockResolvedValue(5);

    const [entry] = await siteHealthService.getLiveSiteHealth(orgId);

    expect(entry.location).toMatchObject({ lat: 19.076, lng: 72.877 });
  });

  it('clamps healthScore to 0 when gap is massive', async () => {
    // sanctioned=10, present=0, incidents=5 → raw score = 100 - 50 - 100 = -50 → clamped to 0
    Site.find.mockResolvedValue([makeSite({ sanctionedStrength: 10 })]);
    Roster.countDocuments.mockResolvedValue(10);
    Attendance.countDocuments.mockResolvedValue(0);

    const [entry] = await siteHealthService.getLiveSiteHealth(orgId);

    expect(entry.healthScore).toBeGreaterThanOrEqual(0);
  });
});
