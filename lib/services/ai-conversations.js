import { tadaDb } from '../database/tada-db.js';

/**
 * AI Conversations Service
 * Handles persistent AI assistant sessions and conversations
 * @module AIConversationsService
 */
export const aiConversationService = {
  /**
   * Get AI conversations for user
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.status] - Filter by status (active, archived, completed)
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of conversations
   */
  async getConversations(userId, options = {}) {
    const { status, limit = 50, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = {};
    if (status) where.status = status;

    return db.select('ai_conversations', {
      where,
      orderBy: { updated_at: 'desc' },
      limit
    });
  },

  /**
   * Create new AI conversation
   * @param {string} userId - User ID
   * @param {Object} conversationData - Conversation data
   * @param {string} [conversationData.name] - Conversation name
   * @param {string} [conversationData.task_id] - Associated task ID
   * @param {Array} conversationData.messages - Initial messages
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created conversation
   */
  async createConversation(userId, conversationData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const conversation = {
      id: uuidv7(),
      name: conversationData.name || null,
      conversation_data: JSON.stringify(conversationData.messages || []),
      task_id: conversationData.task_id || null,
      tool_count: 0,
      token_usage: JSON.stringify({}),
      status: 'active',
      last_message_at: new Date().toISOString(),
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

    db.insert('ai_conversations', conversation);
    return conversation;
  },

  /**
   * Update AI conversation
   * @param {string} userId - User ID
   * @param {string} conversationId - Conversation ID
   * @param {Object} updates - Fields to update
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Updated conversation
   */
  async updateConversation(userId, conversationId, updates, context = {}) {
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
      last_message_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    db.update('ai_conversations', updateData, { id: conversationId });
    return db.selectOne('ai_conversations', { where: { id: conversationId } });
  },

  /**
   * Archive AI conversation
   * @param {string} userId - User ID
   * @param {string} conversationId - Conversation ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Archived conversation
   */
  async archiveConversation(userId, conversationId, context = {}) {
    return this.updateConversation(userId, conversationId, { status: 'archived' }, context);
  }
};