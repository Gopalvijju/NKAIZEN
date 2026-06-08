const faceSignatureService = require('../../src/services/faceSignatureService');
const FaceSignature = require('../../src/models/FaceSignature.model');
const Employee = require('../../src/models/Employee.model');
const logger = require('../../src/utils/logger');

jest.mock('../../src/models/FaceSignature.model');
jest.mock('../../src/models/Employee.model');
jest.mock('../../src/utils/logger');

describe('FaceSignatureService', () => {
  const orgId = 'ORG-001';
  const employeeId = '6a0b57e9e3e2cc75ba5800d0';

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Utility Functions', () => {
    test('euclideanDistance should calculate correctly', () => {
      const a = [0.1, 0.2, 0.3];
      const b = [0.4, 0.5, 0.6];
      // sqrt((0.4-0.1)^2 + (0.5-0.2)^2 + (0.6-0.3)^2) = sqrt(0.09 + 0.09 + 0.09) = sqrt(0.27) approx 0.5196
      const dist = faceSignatureService.euclideanDistance(a, b);
      expect(dist).toBeCloseTo(0.5196, 4);
    });

    test('cosineSimilarity should calculate correctly', () => {
      const a = [1, 0];
      const b = [0, 1];
      expect(faceSignatureService.cosineSimilarity(a, b)).toBe(0);
      
      const c = [1, 1];
      const d = [1, 1];
      expect(faceSignatureService.cosineSimilarity(c, d)).toBeCloseTo(1, 4);
    });

    test('computeQualityScore should return score between 0 and 1', () => {
      const descriptor = Array(128).fill(0).map(() => Math.random());
      const score = faceSignatureService.computeQualityScore(descriptor);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    test('validateDescriptor should check array and values', () => {
      expect(faceSignatureService.validateDescriptor([1, 2, 3])).toBe(true);
      expect(faceSignatureService.validateDescriptor('not array')).toBe(false);
      expect(faceSignatureService.validateDescriptor([1, 'a', 3])).toBe(false);
      expect(faceSignatureService.validateDescriptor([])).toBe(false);
    });

    test('autoTuneThreshold should adjust based on count', () => {
      const base = 0.6;
      expect(faceSignatureService.autoTuneThreshold(5, base)).toBe(0.6);
      expect(faceSignatureService.autoTuneThreshold(15, base)).toBeLessThan(0.6);
      expect(faceSignatureService.autoTuneThreshold(100, base)).toBeLessThan(0.55);
    });
  });

  describe('addDescriptor', () => {
    test('should add new descriptor for employee', async () => {
      Employee.findById.mockResolvedValue({ _id: employeeId });
      FaceSignature.findOne.mockResolvedValue(null);
      
      const descriptor = Array(128).fill(0.1);
      await faceSignatureService.addDescriptor({ orgId, employeeId, descriptor });
      
      expect(FaceSignature).toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('Created FaceSignature'));
    });

    test('should append descriptor if signature already exists', async () => {
      Employee.findById.mockResolvedValue({ _id: employeeId });
      const mockDoc = {
        orgId,
        employeeId,
        descriptors: [{ descriptor: Array(128).fill(0.5) }],
        save: jest.fn().mockResolvedValue(true)
      };
      FaceSignature.findOne.mockResolvedValue(mockDoc);
      
      const descriptor = Array(128).fill(0.1);
      await faceSignatureService.addDescriptor({ orgId, employeeId, descriptor });
      
      expect(mockDoc.descriptors).toHaveLength(2);
      expect(mockDoc.save).toHaveBeenCalled();
    });

    test('should skip duplicate descriptors', async () => {
      Employee.findById.mockResolvedValue({ _id: employeeId });
      const descriptor = Array(128).fill(0.1);
      const mockDoc = {
        orgId,
        employeeId,
        descriptors: [{ descriptor }],
        save: jest.fn()
      };
      FaceSignature.findOne.mockResolvedValue(mockDoc);
      
      await faceSignatureService.addDescriptor({ orgId, employeeId, descriptor });
      
      expect(mockDoc.save).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('Skipping duplicate'));
    });
  });

  describe('matchDescriptor', () => {
    test('should return match when within threshold', async () => {
      const targetDescriptor = Array(128).fill(0.1);
      const mockDocs = [{
        employeeId: { _id: 'emp1', name: 'Alice' },
        status: 'active',
        descriptors: [{ _id: 'd1', descriptor: Array(128).fill(0.1), label: 'label1' }]
      }];
      
      FaceSignature.find.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockDocs)
      });
      
      const result = await faceSignatureService.matchDescriptor({ orgId, descriptor: targetDescriptor });
      
      expect(result.match).toBe(true);
      expect(result.employee.name).toBe('Alice');
    });

    test('should return no match if distance exceeds threshold', async () => {
      const targetDescriptor = Array(128).fill(0.9);
      const mockDocs = [{
        employeeId: { _id: 'emp1' },
        status: 'active',
        descriptors: [{ descriptor: Array(128).fill(0.1) }]
      }];
      
      FaceSignature.find.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockDocs)
      });
      
      const result = await faceSignatureService.matchDescriptor({ orgId, descriptor: targetDescriptor });
      
      expect(result.match).toBe(false);
      expect(result.reason).toBe('threshold_exceeded');
    });
  });

  describe('Batch and Maintenance', () => {
    test('batchEnroll should process multiple entries', async () => {
      Employee.findById.mockResolvedValue({ _id: 'some-id' });
      FaceSignature.findOne.mockResolvedValue(null);
      
      const entries = [
        { employeeId: 'e1', descriptor: Array(128).fill(0.1) },
        { employeeId: 'e2', descriptor: Array(128).fill(0.2) }
      ];
      
      const result = await faceSignatureService.batchEnroll({ orgId, entries });
      expect(result.success).toBe(2);
    });

    test('consolidateDescriptors should average existing descriptors', async () => {
      const mockDoc = {
        descriptors: [
          { descriptor: [0.1, 0.1] },
          { descriptor: [0.3, 0.3] }
        ],
        save: jest.fn().mockResolvedValue(true)
      };
      FaceSignature.findOne.mockResolvedValue(mockDoc);
      
      await faceSignatureService.consolidateDescriptors(orgId, employeeId);
      
      expect(mockDoc.descriptors).toHaveLength(1);
      expect(mockDoc.descriptors[0].descriptor).toEqual([0.2, 0.2]);
    });

    test('purgeStaleDescriptors should remove old entries', async () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 400);
      
      const mockDocs = [{
        descriptors: [
          { createdAt: new Date() },
          { createdAt: oldDate }
        ],
        save: jest.fn().mockResolvedValue(true)
      }];
      FaceSignature.find.mockResolvedValue(mockDocs);
      
      const result = await faceSignatureService.purgeStaleDescriptors(orgId, 365);
      expect(result.purgedCount).toBe(1);
    });
  });

  describe('Error Cases & Missing Methods', () => {
    test('addDescriptor should throw if missing orgId or employeeId', async () => {
      await expect(faceSignatureService.addDescriptor({ descriptor: [] })).rejects.toThrow('orgId and employeeId');
    });

    test('addDescriptor should throw if invalid descriptor', async () => {
      await expect(faceSignatureService.addDescriptor({ orgId, employeeId, descriptor: 'invalid' })).rejects.toThrow('Invalid descriptor');
    });

    test('addDescriptor should throw if employee not found', async () => {
      Employee.findById.mockResolvedValue(null);
      await expect(faceSignatureService.addDescriptor({ orgId, employeeId, descriptor: Array(128).fill(0.1) })).rejects.toThrow('Employee not found');
    });

    test('matchDescriptor should throw if orgId missing', async () => {
      await expect(faceSignatureService.matchDescriptor({ descriptor: [] })).rejects.toThrow('orgId is required');
    });

    test('matchDescriptor should return no match if no signatures found', async () => {
      FaceSignature.find.mockReturnValue({ populate: jest.fn().mockResolvedValue([]) });
      const result = await faceSignatureService.matchDescriptor({ orgId, descriptor: Array(128).fill(0.1) });
      expect(result.match).toBe(false);
      expect(result.reason).toBe('no_signatures_found');
    });

    test('matchDescriptor should skip descriptors with errors during matching', async () => {
      const mockDocs = [{
        employeeId: { _id: 'emp1' },
        descriptors: [{ descriptor: null }] // This will cause error in distance calc
      }];
      FaceSignature.find.mockReturnValue({ populate: jest.fn().mockResolvedValue(mockDocs) });
      const result = await faceSignatureService.matchDescriptor({ orgId, descriptor: Array(128).fill(0.1) });
      expect(result.match).toBe(false);
    });

    test('getSignaturesByEmployee should return populated doc', async () => {
      FaceSignature.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue({ employeeId }) });
      const result = await faceSignatureService.getSignaturesByEmployee(orgId, employeeId);
      expect(result.employeeId).toBe(employeeId);
    });

    test('deleteDescriptor should pull descriptor from array', async () => {
      FaceSignature.findOneAndUpdate.mockResolvedValue({ descriptors: [] });
      const result = await faceSignatureService.deleteDescriptor(orgId, employeeId, 'd1');
      expect(result.descriptors).toHaveLength(0);
      expect(FaceSignature.findOneAndUpdate).toHaveBeenCalled();
    });

    test('getOrgStatistics should summarize data', async () => {
      FaceSignature.find.mockResolvedValue([
        { status: 'active', descriptors: [{ source: 'enrollment', confidence: 0.9 }] },
        { status: 'inactive', descriptors: [{ source: 'import', confidence: 0.8 }] }
      ]);
      const stats = await faceSignatureService.getOrgStatistics(orgId);
      expect(stats.totalEmployeesWithSignatures).toBe(2);
      expect(stats.totalDescriptors).toBe(2);
      expect(stats.averageQuality).toBeCloseTo(0.85);
    });

    test('clearAllSignatures should delete many', async () => {
      FaceSignature.deleteMany.mockResolvedValue({ deletedCount: 5 });
      const result = await faceSignatureService.clearAllSignatures(orgId, true);
      expect(result.deletedCount).toBe(5);
    });

    test('clearAllSignatures should throw without confirmation', async () => {
      await expect(faceSignatureService.clearAllSignatures(orgId, false)).rejects.toThrow('Confirmation required');
    });
  });
});
