const { supabase } = require('../config/postgres');
const logger = require('../utils/logger');
const { randomUUID: uuidv4 } = require('crypto');

class StorageService {
  constructor() {
    this.bucketName = process.env.SUPABASE_STORAGE_BUCKET || 'nkaizen-uploads';
  }

  async uploadFile(file, folder = 'general') {
    try {
      if (!supabase) throw new Error('Supabase client not initialized');

      const fileExt = file.originalname.split('.').pop();
      const fileName = `${folder}/${uuidv4()}.${fileExt}`;
      
      const { error } = await supabase.storage
        .from(this.bucketName)
        .upload(fileName, file.buffer, {
          contentType: file.mimetype,
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.bucketName)
        .getPublicUrl(fileName);

      return {
        path: fileName,
        url: urlData.publicUrl,
        size: file.size,
        mimeType: file.mimetype
      };
    } catch (err) {
      logger.error('Storage upload error:', err.message);
      throw err;
    }
  }

  async deleteFile(path) {
    try {
      const { error } = await supabase.storage
        .from(this.bucketName)
        .remove([path]);
      if (error) throw error;
      return true;
    } catch (err) {
      logger.error('Storage delete error:', err.message);
      return false;
    }
  }
}

module.exports = new StorageService();
