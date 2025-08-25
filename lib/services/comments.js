import { tadaDb } from '../database/tada-db.js';

/**
 * Comments Service
 * Handles all comment and discussion functionality
 * @module CommentsService
 */
export const commentsService = {
  /**
   * Get comments for a task with threading support
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {number} [options.limit=100] - Max results to return
   * @returns {Promise<Array>} Array of comments with threading
   */
  async getTaskComments(userId, taskId, options = {}) {
    const { teamId, orgId, limit = 100 } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('comments', {
      where: { task_id: taskId },
      orderBy: { created_at: 'asc' },
      limit
    });
  },

  /**
   * Create new comment
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} commentData - Comment data
   * @param {string} commentData.content - Comment content
   * @param {string} [commentData.parent_comment_id] - Parent comment for threading
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object>} Created comment
   */
  async createComment(userId, taskId, commentData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const comment = {
      id: uuidv7(),
      task_id: taskId,
      content: commentData.content,
      parent_comment_id: commentData.parent_comment_id || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.insert('comments', comment);
    return comment;
  },

  /**
   * Update comment
   * @param {string} userId - User ID
   * @param {string} commentId - Comment ID
   * @param {Object} updates - Fields to update
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Updated comment
   */
  async updateComment(userId, commentId, updates, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    db.update('comments', updateData, { id: commentId });
    return db.selectOne('comments', { where: { id: commentId } });
  },

  /**
   * Delete comment
   * @param {string} userId - User ID
   * @param {string} commentId - Comment ID
   * @param {Object} [context] - Database context
   * @returns {Promise<boolean>} Success status
   */
  async deleteComment(userId, commentId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.delete('comments', { id: commentId });
    return result.changes > 0;
  }
};