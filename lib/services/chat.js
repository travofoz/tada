import { tadaDb } from '../database/tada-db.js';

/**
 * Chat Service
 * Handles team chat and messaging
 * @module ChatService
 */
export const chatService = {
  /**
   * Get chat channels
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @returns {Promise<Array>} Array of chat channels
   */
  async getChannels(userId, options = {}) {
    const { teamId } = options;
    const db = tadaDb.teams;

    const where = {};
    if (teamId) where.team_id = teamId;

    return db.select('chat_channels', {
      where,
      orderBy: { created_at: 'desc' }
    });
  },

  /**
   * Create chat channel
   * @param {string} userId - User ID
   * @param {Object} channelData - Channel data
   * @param {string} channelData.name - Channel name
   * @param {string} [channelData.description] - Channel description
   * @param {string} channelData.team_id - Team ID
   * @returns {Promise<Object>} Created channel
   */
  async createChannel(userId, channelData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.teams;
    
    const channel = {
      id: uuidv7(),
      name: channelData.name,
      description: channelData.description || null,
      team_id: channelData.team_id,
      created_by: userId,
      created_at: new Date().toISOString()
    };

    db.insert('chat_channels', channel);
    return channel;
  },

  /**
   * Get messages in channel
   * @param {string} channelId - Channel ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=100] - Max messages to return
   * @returns {Promise<Array>} Array of messages
   */
  async getChannelMessages(channelId, options = {}) {
    const { limit = 100 } = options;
    const db = tadaDb.teams;

    return db.select('chat_messages', {
      where: { channel_id: channelId },
      orderBy: { created_at: 'asc' },
      limit
    });
  },

  /**
   * Send message to channel
   * @param {string} userId - User ID
   * @param {string} channelId - Channel ID
   * @param {Object} messageData - Message data
   * @param {string} messageData.content - Message content
   * @returns {Promise<Object>} Created message
   */
  async sendMessage(userId, channelId, messageData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.teams;
    
    const message = {
      id: uuidv7(),
      channel_id: channelId,
      user_id: userId,
      content: messageData.content,
      created_at: new Date().toISOString()
    };

    db.insert('chat_messages', message);
    return message;
  }
};