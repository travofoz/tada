import { tadaDb } from '../database/tada-db.js';

/**
 * Clipboard Service
 * Handles clipboard functionality for copying/reusing content
 * @module ClipboardService
 */
export const clipboardService = {
  /**
   * Get clipboard items
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of clipboard items
   */
  async getClipboardItems(userId, options = {}) {
    const { limit = 50, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('clipboard_items', {
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Add item to clipboard
   * @param {string} userId - User ID
   * @param {Object} itemData - Item data
   * @param {string} itemData.type - Item type (task, project, text, etc.)
   * @param {string} itemData.title - Item title
   * @param {Object} itemData.data - Item data payload
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created clipboard item
   */
  async addToClipboard(userId, itemData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const clipboardItem = {
      id: uuidv7(),
      type: itemData.type,
      title: itemData.title,
      data: JSON.stringify(itemData.data),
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

    db.insert('clipboard_items', clipboardItem);
    return clipboardItem;
  },

  /**
   * Use clipboard item (mark as used)
   * @param {string} userId - User ID
   * @param {string} itemId - Clipboard item ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Used clipboard item
   */
  async useClipboardItem(userId, itemId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.update('clipboard_items', 
      { used_at: new Date().toISOString() }, 
      { id: itemId }
    );

    return db.selectOne('clipboard_items', { where: { id: itemId } });
  }
};