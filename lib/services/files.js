import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Files service layer
 * Business logic for file attachments on projects, tasks, and comments
 */
export const fileService = {
  /**
   * Get files for a resource
   */
  async getFiles(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId, orderBy = 'uploaded_at', direction = 'desc', limit } = options;
    
    if (!['project', 'task', 'comment'].includes(resourceType)) {
      throw new Error('Resource type must be "project", "task", or "comment"');
    }
    
    let whereConditions = [
      'resource_type = @resourceType',
      'resource_id = @resourceId'
    ];
    const params = { resourceType, resourceId };
    
    let sql = `
      SELECT * FROM ${orgId ? 'org_files' : 'files'}
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY ${orderBy} ${direction.toUpperCase()}
    `;
    
    if (limit) {
      sql += ' LIMIT @limit';
      params.limit = limit;
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    return db.select(tableName, sql, params);
  },

  /**
   * Get files for project
   */
  async getProjectFiles(userId, projectId, options = {}) {
    return this.getFiles(userId, 'project', projectId, options);
  },

  /**
   * Get files for task
   */
  async getTaskFiles(userId, taskId, options = {}) {
    return this.getFiles(userId, 'task', taskId, options);
  },

  /**
   * Get files for comment
   */
  async getCommentFiles(userId, commentId, options = {}) {
    return this.getFiles(userId, 'comment', commentId, options);
  },

  /**
   * Create file record (after file upload to filesystem)
   */
  async createFile(userId, resourceType, resourceId, fileData, options = {}) {
    const { teamId, orgId } = options;
    const {
      original_filename,
      file_size,
      mime_type,
      file_id = null // Optional pre-generated ID
    } = fileData;
    
    if (!['project', 'task', 'comment'].includes(resourceType)) {
      throw new Error('Resource type must be "project", "task", or "comment"');
    }
    
    if (!original_filename?.trim()) {
      throw new Error('Original filename is required');
    }
    
    if (!file_size || file_size <= 0) {
      throw new Error('File size must be greater than 0');
    }
    
    if (!mime_type?.trim()) {
      throw new Error('MIME type is required');
    }
    
    // Use provided ID or generate new one (matches filesystem filename)
    const fileRecordId = file_id || uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    const insertData = {
      id: fileRecordId,
      resource_type: resourceType,
      resource_id: resourceId,
      original_filename: original_filename.trim(),
      file_size,
      mime_type: mime_type.trim(),
      uploaded_at: new Date().toISOString()
    };
    
    // Add uploaded_by_user_id for org files
    if (orgId) {
      insertData.uploaded_by_user_id = userId;
    }
    
    await db.insert(tableName, insertData);
    
    return this.getFile(userId, fileRecordId, options);
  },

  /**
   * Create project file
   */
  async createProjectFile(userId, projectId, fileData, options = {}) {
    return this.createFile(userId, 'project', projectId, fileData, options);
  },

  /**
   * Create task file
   */
  async createTaskFile(userId, taskId, fileData, options = {}) {
    return this.createFile(userId, 'task', taskId, fileData, options);
  },

  /**
   * Create comment file
   */
  async createCommentFile(userId, commentId, fileData, options = {}) {
    return this.createFile(userId, 'comment', commentId, fileData, options);
  },

  /**
   * Get single file record
   */
  async getFile(userId, fileId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    const sql = `SELECT * FROM ${tableName} WHERE id = @fileId`;
    return db.selectOne(tableName, sql, { fileId });
  },

  /**
   * Delete file record (does not delete filesystem file)
   */
  async deleteFile(userId, fileId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    // Get file to verify ownership (for user files)
    const file = await this.getFile(userId, fileId, options);
    if (!file) {
      throw new Error('File not found');
    }
    
    // For org files, verify upload ownership
    if (orgId && file.uploaded_by_user_id !== userId) {
      throw new Error('Cannot delete file uploaded by another user');
    }
    
    const result = await db.delete(tableName, { id: fileId });
    
    return {
      deleted: result.changes > 0,
      file_path: fileId, // Return filesystem path for cleanup
      original_filename: file.original_filename
    };
  },

  /**
   * Get file statistics for resource
   */
  async getFileStats(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!['project', 'task', 'comment'].includes(resourceType)) {
      throw new Error('Resource type must be "project", "task", or "comment"');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    const sql = `
      SELECT 
        COUNT(*) as total_files,
        SUM(file_size) as total_size_bytes,
        AVG(file_size) as avg_file_size,
        COUNT(DISTINCT mime_type) as unique_mime_types,
        COUNT(DISTINCT ${orgId ? 'uploaded_by_user_id' : 'id'}) as unique_uploaders
      FROM ${tableName}
      WHERE resource_type = @resourceType AND resource_id = @resourceId
    `;
    
    const stats = await db.selectOne(tableName, sql, { resourceType, resourceId });
    
    return {
      ...stats,
      total_size_mb: stats.total_size_bytes ? (stats.total_size_bytes / (1024 * 1024)).toFixed(2) : 0,
      avg_file_size_kb: stats.avg_file_size ? (stats.avg_file_size / 1024).toFixed(2) : 0
    };
  },

  /**
   * Get files by MIME type category
   */
  async getFilesByType(userId, resourceType, resourceId, mimeCategory, options = {}) {
    const { teamId, orgId } = options;
    
    if (!['project', 'task', 'comment'].includes(resourceType)) {
      throw new Error('Resource type must be "project", "task", or "comment"');
    }
    
    const mimePatterns = {
      image: 'image/%',
      document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      spreadsheet: ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
      video: 'video/%',
      audio: 'audio/%',
      archive: ['application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed']
    };
    
    const pattern = mimePatterns[mimeCategory];
    if (!pattern) {
      throw new Error('Invalid MIME category');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    let sql, params;
    
    if (typeof pattern === 'string') {
      sql = `
        SELECT * FROM ${tableName}
        WHERE resource_type = @resourceType 
          AND resource_id = @resourceId 
          AND mime_type LIKE @pattern
        ORDER BY uploaded_at DESC
      `;
      params = { resourceType, resourceId, pattern };
    } else {
      const placeholders = pattern.map((_, i) => `@mime${i}`).join(', ');
      sql = `
        SELECT * FROM ${tableName}
        WHERE resource_type = @resourceType 
          AND resource_id = @resourceId 
          AND mime_type IN (${placeholders})
        ORDER BY uploaded_at DESC
      `;
      params = { resourceType, resourceId };
      pattern.forEach((mime, i) => {
        params[`mime${i}`] = mime;
      });
    }
    
    return db.select(tableName, sql, params);
  },

  /**
   * Get recent uploads
   */
  async getRecentUploads(userId, options = {}) {
    const { teamId, orgId, limit = 20, days = 7 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    const sql = `
      SELECT * FROM ${tableName}
      WHERE uploaded_at >= @cutoff
        ${orgId ? 'AND uploaded_by_user_id = @userId' : ''}
      ORDER BY uploaded_at DESC
      LIMIT @limit
    `;
    
    const params = { cutoff, limit };
    if (orgId) {
      params.userId = userId;
    }
    
    return db.select(tableName, sql, params);
  },

  /**
   * Get storage usage summary
   */
  async getStorageUsage(userId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    const sql = `
      SELECT 
        resource_type,
        COUNT(*) as file_count,
        SUM(file_size) as total_size_bytes,
        AVG(file_size) as avg_file_size
      FROM ${tableName}
      ${orgId ? 'WHERE uploaded_by_user_id = @userId' : ''}
      GROUP BY resource_type
      ORDER BY total_size_bytes DESC
    `;
    
    const params = orgId ? { userId } : {};
    const usage = await db.select(tableName, sql, params);
    
    return usage.map(row => ({
      ...row,
      total_size_mb: (row.total_size_bytes / (1024 * 1024)).toFixed(2),
      avg_file_size_kb: (row.avg_file_size / 1024).toFixed(2)
    }));
  },

  /**
   * Bulk delete files for resource (cleanup on resource deletion)
   */
  async deleteResourceFiles(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!['project', 'task', 'comment'].includes(resourceType)) {
      throw new Error('Resource type must be "project", "task", or "comment"');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_files' : 'files';
    
    return db.transaction(async () => {
      // Get all files for cleanup
      const files = await this.getFiles(userId, resourceType, resourceId, options);
      
      // Delete all file records
      const result = await db.delete(tableName, {
        resource_type: resourceType,
        resource_id: resourceId
      });
      
      return {
        deletedCount: result.changes,
        deletedFiles: files.map(f => ({
          id: f.id,
          original_filename: f.original_filename,
          file_path: f.id // For filesystem cleanup
        }))
      };
    });
  },

  /**
   * Validate file upload constraints
   */
  validateFileUpload(fileData, options = {}) {
    const { maxSizeBytes = 10 * 1024 * 1024, allowedMimeTypes = [] } = options; // 10MB default
    
    const { file_size, mime_type, original_filename } = fileData;
    
    const errors = [];
    
    if (file_size > maxSizeBytes) {
      errors.push(`File size ${(file_size / (1024 * 1024)).toFixed(2)}MB exceeds maximum ${(maxSizeBytes / (1024 * 1024)).toFixed(2)}MB`);
    }
    
    if (allowedMimeTypes.length > 0 && !allowedMimeTypes.includes(mime_type)) {
      errors.push(`File type ${mime_type} is not allowed`);
    }
    
    // Check for dangerous file extensions
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.jar'];
    const extension = original_filename.toLowerCase().split('.').pop();
    if (dangerousExtensions.some(ext => ext.slice(1) === extension)) {
      errors.push(`File extension .${extension} is not allowed for security reasons`);
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
};