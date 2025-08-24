import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';
import { userResolver } from './user-resolver.js';

/**
 * Notifications service layer
 * Business logic for user and organization notifications
 */
export const notificationService = {
  /**
   * Get user notifications
   */
  async getUserNotifications(userId, options = {}) {
    const { isRead, type, limit = 50 } = options;
    
    let whereConditions = [];
    const params = { limit };
    
    if (isRead !== undefined) {
      whereConditions.push('is_read = @isRead');
      params.isRead = isRead ? 1 : 0;
    }
    
    if (type) {
      whereConditions.push('notification_type = @type');
      params.type = type;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    const sql = `
      SELECT * FROM user_notifications 
      ${whereClause} 
      ORDER BY created_at DESC 
      LIMIT @limit
    `;
    
    return tadaDb.user(userId).select('user_notifications', sql, params);
  },

  /**
   * Create user notification
   */
  async createUserNotification(userId, notificationData) {
    const {
      sender_user_id = null,
      notification_type = 'info',
      title,
      content,
      resource_type = null,
      resource_id = null,
      action_url = null
    } = notificationData;
    
    if (!title?.trim() || !content?.trim()) {
      throw new Error('Title and content are required');
    }
    
    const notificationId = uuidv7();
    
    await tadaDb.user(userId).insert('user_notifications', {
      id: notificationId,
      sender_user_id,
      notification_type,
      title: title.trim(),
      content: content.trim(),
      resource_type,
      resource_id,
      action_url,
      is_read: 0,
      created_at: new Date().toISOString()
    });
    
    return this.getUserNotification(userId, notificationId);
  },

  /**
   * Get single user notification
   */
  async getUserNotification(userId, notificationId) {
    const sql = 'SELECT * FROM user_notifications WHERE id = @notificationId';
    return tadaDb.user(userId).selectOne('user_notifications', sql, { notificationId });
  },

  /**
   * Mark user notification as read
   */
  async markUserNotificationRead(userId, notificationId) {
    const result = await tadaDb.user(userId).update('user_notifications', 
      { is_read: 1 },
      { id: notificationId }
    );
    
    return {
      marked: result.changes > 0
    };
  },

  /**
   * Mark all user notifications as read
   */
  async markAllUserNotificationsRead(userId, options = {}) {
    const { type } = options;
    
    let whereConditions = ['is_read = 0'];
    const params = {};
    
    if (type) {
      whereConditions.push('notification_type = @type');
      params.type = type;
    }
    
    // Build update conditions 
    const updateWhere = { is_read: 0 };
    if (type) {
      updateWhere.notification_type = type;
    }
    
    const result = await tadaDb.user(userId).update('user_notifications', 
      { is_read: 1 }, 
      updateWhere
    );
    
    return {
      markedCount: result.changes
    };
  },

  /**
   * Delete user notification
   */
  async deleteUserNotification(userId, notificationId) {
    const result = await tadaDb.user(userId).delete('user_notifications', { id: notificationId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Get organization notifications
   */
  async getOrgNotifications(orgId, options = {}) {
    const { teamId, type, limit = 50 } = options;
    
    let whereConditions = [];
    const params = { limit };
    
    if (teamId) {
      whereConditions.push('team_id = @teamId');
      params.teamId = teamId;
    } else {
      whereConditions.push('team_id IS NULL');
    }
    
    if (type) {
      whereConditions.push('notification_type = @type');
      params.type = type;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    const sql = `
      SELECT * FROM org_notifications 
      ${whereClause} 
      ORDER BY created_at DESC 
      LIMIT @limit
    `;
    
    return tadaDb.org(orgId).select('org_notifications', sql, params);
  },

  /**
   * Create organization notification
   */
  async createOrgNotification(orgId, notificationData) {
    const {
      sender_user_id = null,
      team_id = null,
      notification_type = 'info',
      title,
      content,
      resource_type = null,
      resource_id = null,
      action_url = null
    } = notificationData;
    
    if (!title?.trim() || !content?.trim()) {
      throw new Error('Title and content are required');
    }
    
    const notificationId = uuidv7();
    
    await tadaDb.org(orgId).insert('org_notifications', {
      id: notificationId,
      sender_user_id,
      team_id,
      notification_type,
      title: title.trim(),
      content: content.trim(),
      resource_type,
      resource_id,
      action_url,
      created_at: new Date().toISOString()
    });
    
    return this.getOrgNotification(orgId, notificationId);
  },

  /**
   * Get single organization notification
   */
  async getOrgNotification(orgId, notificationId) {
    const sql = 'SELECT * FROM org_notifications WHERE id = @notificationId';
    return tadaDb.org(orgId).selectOne('org_notifications', sql, { notificationId });
  },

  /**
   * Mark organization notification as read by user
   */
  async markOrgNotificationRead(orgId, notificationId, userId) {
    return tadaDb.org(orgId).transaction(async () => {
      // Check if already marked as read by this user
      const existingRead = await tadaDb.org(orgId).selectOne('org_notification_reads', 
        'SELECT * FROM org_notification_reads WHERE notification_id = @notificationId AND user_id = @userId',
        { notificationId, userId }
      );
      
      if (existingRead) {
        return { alreadyRead: true };
      }
      
      const readId = uuidv7();
      await tadaDb.org(orgId).insert('org_notification_reads', {
        id: readId,
        notification_id: notificationId,
        user_id: userId,
        read_at: new Date().toISOString()
      });
      
      return { marked: true };
    });
  },

  /**
   * Get organization notification read status for user
   */
  async getOrgNotificationReads(orgId, notificationId) {
    const sql = `
      SELECT * FROM org_notification_reads 
      WHERE notification_id = @notificationId
      ORDER BY read_at DESC
    `;
    
    const reads = await tadaDb.org(orgId).select('org_notification_reads', sql, { notificationId });
    
    // Enrich with user info from system database
    return userResolver.enrichWithUserInfo(reads);
  },

  /**
   * Delete organization notification
   */
  async deleteOrgNotification(orgId, notificationId) {
    const result = await tadaDb.org(orgId).delete('org_notifications', { id: notificationId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Get unread notification counts
   */
  async getUnreadCounts(userId, options = {}) {
    const { orgId } = options;
    
    const userCount = await tadaDb.user(userId).selectOne('user_notifications',
      'SELECT COUNT(*) as count FROM user_notifications WHERE is_read = 0'
    );
    
    const result = {
      user: userCount?.count || 0
    };
    
    if (orgId) {
      // Get org notifications that this user hasn't read
      const orgCount = await tadaDb.org(orgId).selectOne('org_notifications',
        `SELECT COUNT(*) as count 
         FROM org_notifications on 
         WHERE NOT EXISTS (
           SELECT 1 FROM org_notification_reads onr 
           WHERE onr.notification_id = on.id AND onr.user_id = @userId
         )`,
        { userId }
      );
      
      result.org = orgCount?.count || 0;
    }
    
    return result;
  },

  /**
   * Bulk create notifications for multiple users
   */
  async bulkCreateUserNotifications(userIds, notificationData) {
    const {
      sender_user_id = null,
      notification_type = 'info',
      title,
      content,
      resource_type = null,
      resource_id = null,
      action_url = null
    } = notificationData;
    
    if (!title?.trim() || !content?.trim()) {
      throw new Error('Title and content are required');
    }
    
    const results = [];
    
    for (const userId of userIds) {
      try {
        const notification = await this.createUserNotification(userId, notificationData);
        results.push({ userId, success: true, notification });
      } catch (error) {
        results.push({ userId, success: false, error: error.message });
      }
    }
    
    return results;
  }
};