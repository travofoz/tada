import { tadaDb } from '@/lib/database/tada-db';

/**
 * User Resolution Service
 * Centralized cross-database user lookups for names/emails
 * Handles the fact that user data is in system.db while services operate in user/org databases
 */
export const userResolver = {
  /**
   * Get user info by ID from system database
   */
  async getUserInfo(userId) {
    if (!userId || userId === 'system') {
      return { id: 'system', name: 'System', email: null };
    }
    
    const sql = 'SELECT id, name, email FROM users WHERE id = @userId';
    const user = await tadaDb.system.selectOne('users', sql, { userId });
    
    return user || { id: userId, name: 'Unknown User', email: null };
  },

  /**
   * Get multiple users info by IDs
   */
  async getUsersInfo(userIds) {
    if (!userIds || userIds.length === 0) {
      return {};
    }
    
    // Filter out system/null IDs and deduplicate
    const validIds = [...new Set(userIds.filter(id => id && id !== 'system'))];
    
    if (validIds.length === 0) {
      return {};
    }
    
    const placeholders = validIds.map((_, i) => `@userId${i}`).join(', ');
    const params = {};
    validIds.forEach((id, i) => {
      params[`userId${i}`] = id;
    });
    
    const sql = `SELECT id, name, email FROM users WHERE id IN (${placeholders})`;
    const users = await tadaDb.system.select('users', sql, params);
    
    // Return as lookup map
    const userMap = {};
    users.forEach(user => {
      userMap[user.id] = user;
    });
    
    // Add missing users as unknown
    validIds.forEach(id => {
      if (!userMap[id]) {
        userMap[id] = { id, name: 'Unknown User', email: null };
      }
    });
    
    // Add system user if requested
    if (userIds.includes('system')) {
      userMap.system = { id: 'system', name: 'System', email: null };
    }
    
    return userMap;
  },

  /**
   * Enrich records with user names/emails
   * Takes array of records with user_id fields and adds user_name/user_email
   */
  async enrichWithUserInfo(records, userIdField = 'user_id') {
    if (!records || records.length === 0) {
      return records;
    }
    
    // Extract all user IDs from records
    const userIds = records
      .map(record => record[userIdField])
      .filter(Boolean);
    
    if (userIds.length === 0) {
      return records;
    }
    
    // Get user info
    const users = await this.getUsersInfo(userIds);
    
    // Enrich records
    return records.map(record => {
      const userId = record[userIdField];
      const user = users[userId];
      
      return {
        ...record,
        user_name: user?.name || 'Unknown User',
        user_email: user?.email || null
      };
    });
  },

  /**
   * Enrich records with multiple user fields
   * Handles records with multiple user ID fields (sender_user_id, uploaded_by_user_id, etc.)
   */
  async enrichWithMultipleUserInfo(records, userFieldMappings = {}) {
    if (!records || records.length === 0) {
      return records;
    }
    
    // Extract all user IDs from all specified fields
    const allUserIds = [];
    records.forEach(record => {
      Object.keys(userFieldMappings).forEach(field => {
        if (record[field]) {
          allUserIds.push(record[field]);
        }
      });
    });
    
    if (allUserIds.length === 0) {
      return records;
    }
    
    // Get user info
    const users = await this.getUsersInfo(allUserIds);
    
    // Enrich records
    return records.map(record => {
      const enrichedRecord = { ...record };
      
      Object.entries(userFieldMappings).forEach(([userIdField, outputFields]) => {
        const userId = record[userIdField];
        const user = users[userId];
        
        if (outputFields.name) {
          enrichedRecord[outputFields.name] = user?.name || 'Unknown User';
        }
        if (outputFields.email) {
          enrichedRecord[outputFields.email] = user?.email || null;
        }
      });
      
      return enrichedRecord;
    });
  }
};