import { tadaDb } from '../database/tada-db.js';

/**
 * Files Service
 * Handles file uploads, attachments, and document management
 * @module FilesService
 */
export const filesService = {
  /**
   * Get files for a task
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {number} [options.limit=50] - Max results to return
   * @returns {Promise<Array>} Array of files
   */
  async getTaskFiles(userId, taskId, options = {}) {
    const { teamId, orgId, limit = 50 } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('files', {
      where: { task_id: taskId },
      orderBy: { uploaded_at: 'desc' },
      limit
    });
  },

  /**
   * Get single file by ID
   * @param {string} userId - User ID
   * @param {string} fileId - File ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object|null>} File object or null
   */
  async getFile(userId, fileId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.selectOne('files', { where: { id: fileId } });
  },

  /**
   * Create file record after upload
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} fileData - File metadata
   * @param {string} fileData.original_filename - Original filename
   * @param {number} fileData.file_size - File size in bytes
   * @param {string} fileData.mime_type - MIME type
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created file record
   */
  async createFile(userId, taskId, fileData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const file = {
      id: uuidv7(),
      task_id: taskId,
      original_filename: fileData.original_filename,
      file_size: fileData.file_size,
      mime_type: fileData.mime_type,
      uploaded_at: new Date().toISOString()
    };

    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.insert('files', file);
    return file;
  },

  /**
   * Delete file record (filesystem cleanup should happen separately)
   * @param {string} userId - User ID
   * @param {string} fileId - File ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object|null>} Deleted file record for cleanup
   */
  async deleteFile(userId, fileId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    // Get file info before deletion for filesystem cleanup
    const file = db.selectOne('files', { where: { id: fileId } });
    
    if (file) {
      db.delete('files', { id: fileId });
    }
    
    return file;
  },

  /**
   * Get recent file uploads
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {number} [options.limit=20] - Max results to return
   * @returns {Promise<Array>} Array of recent files
   */
  async getRecentUploads(userId, options = {}) {
    const { teamId, orgId, limit = 20 } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('files', {
      orderBy: { uploaded_at: 'desc' },
      limit
    });
  },

  /**
   * Get user storage usage
   * @param {string} userId - User ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Storage statistics
   */
  async getStorageStats(userId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const files = db.select('files', {});
    
    const totalFiles = files.length;
    const totalSize = files.reduce((sum, file) => sum + (file.file_size || 0), 0);
    const fileTypes = {};
    
    files.forEach(file => {
      const type = file.mime_type?.split('/')[0] || 'unknown';
      fileTypes[type] = (fileTypes[type] || 0) + 1;
    });

    return {
      totalFiles,
      totalSize,
      totalSizeMB: Math.round(totalSize / (1024 * 1024) * 100) / 100,
      fileTypes
    };
  }
};