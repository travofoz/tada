import { tadaDb } from '../database/tada-db.js';

/**
 * Webhooks Service
 * Handles webhook management and delivery
 * @module WebhooksService
 */
export const webhooksService = {
  /**
   * Get webhooks for user
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {boolean} [options.activeOnly=true] - Only active webhooks
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of webhooks
   */
  async getWebhooks(userId, options = {}) {
    const { activeOnly = true, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = {};
    if (activeOnly) where.is_active = true;

    return db.select('user_webhooks', {
      where,
      orderBy: { created_at: 'desc' }
    });
  },

  /**
   * Create webhook
   * @param {string} userId - User ID
   * @param {Object} webhookData - Webhook data
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created webhook
   */
  async createWebhook(userId, webhookData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const webhook = {
      id: uuidv7(),
      name: webhookData.name,
      webhook_type: webhookData.webhook_type || 'outgoing',
      url: webhookData.url || null,
      events: JSON.stringify(webhookData.events || []),
      config: JSON.stringify(webhookData.config || {}),
      is_active: true,
      secret_key: uuidv7(),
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

    db.insert('user_webhooks', webhook);
    return webhook;
  }
};