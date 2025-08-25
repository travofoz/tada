import { tadaDb } from '../database/tada-db.js';

/**
 * SWOT Analysis Service
 * Handles Strengths, Weaknesses, Opportunities, and Threats analysis
 * @module SwotService
 */
export const swotService = {
  /**
   * Get SWOT analysis for task/project
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of SWOT items
   */
  async getSwotAnalysis(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('swot_analysis', {
      where: { task_id: taskId },
      orderBy: { created_at: 'desc' }
    });
  },

  /**
   * Create SWOT analysis item
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} swotData - SWOT data
   * @param {string} swotData.category - SWOT category (strength, weakness, opportunity, threat)
   * @param {string} swotData.title - SWOT title
   * @param {string} swotData.description - SWOT description
   * @param {string} [swotData.impact_level='medium'] - Impact level
   * @param {boolean} [swotData.ai_generated=false] - AI generated flag
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created SWOT item
   */
  async createSwotItem(userId, taskId, swotData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const swotItem = {
      id: uuidv7(),
      task_id: taskId,
      category: swotData.category,
      title: swotData.title,
      description: swotData.description,
      impact_level: swotData.impact_level || 'medium',
      status: 'active',
      ai_generated: swotData.ai_generated || false,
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

    db.insert('swot_analysis', swotItem);
    return swotItem;
  }
};