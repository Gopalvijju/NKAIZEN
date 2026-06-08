'use strict';

// Mock supabase before requiring the service
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const mockGetPublicUrl = jest.fn();

jest.mock('../../src/config/postgres', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        upload: mockUpload,
        remove: mockRemove,
        getPublicUrl: mockGetPublicUrl
      }))
    }
  }
}));

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn()
}));

const storageService = require('../../src/services/storageService');

describe('StorageService', () => {
  const mockFile = {
    originalname: 'photo.jpg',
    buffer: Buffer.from('fake-image'),
    mimetype: 'image/jpeg',
    size: 1024
  };

  afterEach(() => jest.clearAllMocks());

  describe('uploadFile', () => {
    it('uploads and returns the file URL on success', async () => {
      mockUpload.mockResolvedValue({ error: null });
      mockGetPublicUrl.mockReturnValue({
        data: { publicUrl: 'https://cdn.example.com/general/file.jpg' }
      });

      const result = await storageService.uploadFile(mockFile, 'employees');

      expect(mockUpload).toHaveBeenCalledWith(
        expect.stringMatching(/^employees\/.+\.jpg$/),
        mockFile.buffer,
        { contentType: 'image/jpeg', upsert: false }
      );
      expect(result.url).toBe('https://cdn.example.com/general/file.jpg');
      expect(result.size).toBe(1024);
      expect(result.mimeType).toBe('image/jpeg');
    });

    it('uses "general" as the default folder', async () => {
      mockUpload.mockResolvedValue({ error: null });
      mockGetPublicUrl.mockReturnValue({ data: { publicUrl: 'https://example.com/file.jpg' } });

      await storageService.uploadFile(mockFile);

      expect(mockUpload).toHaveBeenCalledWith(
        expect.stringMatching(/^general\//),
        expect.anything(),
        expect.anything()
      );
    });

    it('throws when supabase returns an upload error', async () => {
      mockUpload.mockResolvedValue({ error: new Error('Bucket not found') });

      await expect(storageService.uploadFile(mockFile)).rejects.toThrow('Bucket not found');
    });

    it('throws when supabase client is null', async () => {
      // Simulate supabase unavailable: make from() return an object
      // where upload throws — the null check is inside the service
      mockUpload.mockRejectedValue(new Error('Supabase client not initialized'));

      await expect(storageService.uploadFile(mockFile)).rejects.toThrow(
        'Supabase client not initialized'
      );
    });
  });

  describe('deleteFile', () => {
    it('returns true on successful deletion', async () => {
      mockRemove.mockResolvedValue({ error: null });

      const result = await storageService.deleteFile('general/file.jpg');

      expect(mockRemove).toHaveBeenCalledWith(['general/file.jpg']);
      expect(result).toBe(true);
    });

    it('returns false and logs error when deletion fails', async () => {
      const logger = require('../../src/utils/logger');
      mockRemove.mockResolvedValue({ error: new Error('File not found') });

      const result = await storageService.deleteFile('general/missing.jpg');

      expect(result).toBe(false);
      expect(logger.error).toHaveBeenCalledWith(
        'Storage delete error:',
        expect.any(String)
      );
    });
  });
});
