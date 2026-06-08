const sslgService = require('../../src/services/sslgService');
const Contract = require('../../src/models/Contract.model');
const Attendance = require('../../src/models/Attendance.model');
const SSLGLog = require('../../src/models/SSLG.model');

jest.mock('../../src/models/Contract.model');
jest.mock('../../src/models/Attendance.model');
jest.mock('../../src/models/SSLG.model');
jest.mock('../../src/models/Site.model');

describe('SSLGService unit tests', () => {
  const orgId = 'ORG-001';
  const contractId = 'CONTRACT-1';

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateDailyMetrics', () => {
    test('should calculate POM score based on deployment', async () => {
      const site1 = { _id: 'site1', siteName: 'Site 1', sanctionedStrength: 10 };
      const site2 = { _id: 'site2', siteName: 'Site 2', sanctionedStrength: 20 };
      
      Contract.findOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: contractId,
          orgId,
          siteIds: [site1, site2]
        })
      });

      // Mock attendance: 8 at site1 (2 gap), 20 at site2 (full)
      Attendance.countDocuments
        .mockResolvedValueOnce(8)
        .mockResolvedValueOnce(20);

      SSLGLog.findOneAndUpdate.mockResolvedValue({
        peaceOfMindScore: 88, // 100 * (28/30) - 1*5 approx 88
        attendanceRate: 93.33
      });

      const result = await sslgService.calculateDailyMetrics(orgId, contractId);
      
      expect(result).toBeDefined();
      expect(Attendance.countDocuments).toHaveBeenCalledTimes(2);
      expect(SSLGLog.findOneAndUpdate).toHaveBeenCalled();
    });

    test('should return null if contract not found', async () => {
      Contract.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });
      const result = await sslgService.calculateDailyMetrics(orgId, contractId);
      expect(result).toBeNull();
    });
  });

  describe('calculateServiceCredits', () => {
    test('should calculate credits based on average POM score', async () => {
      const month = '2026-05-01';
      SSLGLog.find.mockResolvedValue([
        { peaceOfMindScore: 92 },
        { peaceOfMindScore: 88 }
      ]);

      const result = await sslgService.calculateServiceCredits(orgId, contractId, month);
      
      expect(result.averagePomScore).toBe(90);
      expect(result.creditPercent).toBe(2); // Based on 90-95 slab
    });

    test('should apply 5% credit for 85 average score', async () => {
      SSLGLog.find.mockResolvedValue([{ peaceOfMindScore: 85 }]);
      const result = await sslgService.calculateServiceCredits(orgId, contractId, '2026-05-01');
      expect(result.creditPercent).toBe(5);
    });

    test('should apply 10% credit for score below 80', async () => {
      SSLGLog.find.mockResolvedValue([{ peaceOfMindScore: 75 }]);
      const result = await sslgService.calculateServiceCredits(orgId, contractId, '2026-05-01');
      expect(result.creditPercent).toBe(10);
    });
  });
});
