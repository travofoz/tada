import { tadaDb } from '../database/tada-db.js';

/**
 * Notifications Service
 * Handles user notifications and alerts
 * @module NotificationsService
 */
export const notificationsService = {
  /**
   * Get notifications for user
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {boolean} [options.unreadOnly=false] - Only unread notifications
   * @param {string} [options.type] - Filter by notification type
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of notifications
   */
  async getNotifications(userId, options = {}) {
    const { unreadOnly = false, type, limit = 50, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = {};
    if (unreadOnly) where.is_read = false;
    if (type) where.type = type;

    return db.select('notifications', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Create new notification
   * @param {string} userId - User ID
   * @param {Object} notificationData - Notification data
   * @param {string} notificationData.type - Notification type (info, warning, success, error)
   * @param {string} notificationData.title - Notification title
   * @param {string} notificationData.content - Notification content
   * @param {string} [notificationData.task_id] - Related task ID
   * @param {string} [notificationData.action_url] - Action URL/deep link
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created notification
   */
  async createNotification(userId, notificationData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const notification = {
      id: uuidv7(),
      type: notificationData.type || 'info',
      title: notificationData.title,
      content: notificationData.content,
      task_id: notificationData.task_id || null,
      action_url: notificationData.action_url || null,
      is_read: false,
      created_at: new Date().toISOString()
    };

    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.insert('notifications', notification);
    return notification;
  },

  /**
   * Mark notification as read
   * @param {string} userId - User ID
   * @param {string} notificationId - Notification ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Updated notification
   */
  async markAsRead(userId, notificationId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.update('notifications', { is_read: true }, { id: notificationId });
    return db.selectOne('notifications', { where: { id: notificationId } });
  },

  /**
   * Mark all notifications as read
   * @param {string} userId - User ID
   * @param {Object} [context] - Database context
   * @returns {Promise<number>} Number of notifications marked as read
   */
  async markAllAsRead(userId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.update('notifications', { is_read: true }, { is_read: false });
    return result.changes;
  },

  /**
   * Delete notification
   * @param {string} userId - User ID
   * @param {string} notificationId - Notification ID
   * @param {Object} [context] - Database context
   * @returns {Promise<boolean>} Success status
   */
  async deleteNotification(userId, notificationId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.delete('notifications', { id: notificationId });
    return result.changes > 0;
  },

  /**
   * Get user notifications (alias for getNotifications)
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @returns {Promise<Array>} Array of notifications
   */
  async getUserNotifications(userId, options = {}) {
    return this.getNotifications(userId, options);
  },

  /**
   * Get unread counts for different notification types
   * @param {string} userId - User ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Unread counts by type
   */
  async getUnreadCounts(userId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const notifications = db.select('notifications', {
      where: { is_read: false }
    });

    const counts = {
      total: notifications.length,
      info: 0,
      warning: 0,
      success: 0,
      error: 0
    };

    notifications.forEach(notification => {
      const type = notification.type || 'info';
      if (counts.hasOwnProperty(type)) {
        counts[type]++;
      }
    });

    return counts;
  },

  /**
   * Get unread count
   * @param {string} userId - User ID
   * @param {Object} [context] - Database context
   * @returns {Promise<number>} Unread notifications count
   */
  async getUnreadCount(userId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const notifications = db.select('notifications', {
      where: { is_read: false }
    });

    return notifications.length;
  }
};