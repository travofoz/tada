import { tadaDb } from '../database/tada-db.js';

/**
 * Activity Service
 * Handles all activity-related business logic
 * @module ActivityService
 */
export const activityService = {
  /**
   * Get user activities with filtering
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.actionType] - Filter by action type
   * @param {string} [options.resourceType] - Filter by resource type
   * @returns {Promise<Array>} Array of activities
   */
  async getUserActivities(userId, options = {}) {
    const { limit = 50, actionType, resourceType } = options;
    const db = tadaDb.user(userId);
    
    const where = {};
    if (actionType) where.type = actionType;
    if (resourceType) where.resource_type = resourceType;
    
    return db.select('activities', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Get team activities with filtering
   * @param {string} teamId - Team ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.actionType] - Filter by action type
   * @param {string} [options.resourceType] - Filter by resource type
   * @returns {Promise<Array>} Array of activities
   */
  async getTeamActivities(teamId, options = {}) {
    const { limit = 50, actionType, resourceType } = options;
    const db = tadaDb.teams;
    
    const where = { team_id: teamId };
    if (actionType) where.type = actionType;
    if (resourceType) where.resource_type = resourceType;
    
    return db.select('activities', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Get organization activities with filtering
   * @param {string} orgId - Organization ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=50] - Max results to return
   * @param {string} [options.actionType] - Filter by action type
   * @param {string} [options.resourceType] - Filter by resource type
   * @param {string} [options.teamId] - Filter by team within org
   * @returns {Promise<Array>} Array of activities
   */
  async getOrgActivities(orgId, options = {}) {
    const { limit = 50, actionType, resourceType, teamId } = options;
    const db = tadaDb.org(orgId);
    
    const where = {};
    if (teamId) where.team_id = teamId;
    if (actionType) where.type = actionType;
    if (resourceType) where.resource_type = resourceType;
    
    return db.select('activities', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Create activity log entry
   * @param {string} userId - User ID
   * @param {string} type - Activity type
   * @param {Object} data - Activity data
   * @param {string} data.title - Activity title
   * @param {string} [data.description] - Activity description
   * @param {string} [data.taskId] - Related task ID
   * @param {Object} [data.metadata] - Additional metadata
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object>} Created activity
   */
  async logActivity(userId, type, data, context = {}) {
    const { uuidv7 } = require('uuidv7');
    const { teamId, orgId } = context;
    
    const activity = {
      id: uuidv7(),
      type,
      title: data.title,
      description: data.description,
      task_id: data.taskId || null,
      metadata: JSON.stringify(data.metadata || {}),
      created_at: new Date().toISOString()
    };

    if (orgId) {
      const db = tadaDb.org(orgId);
      return db.insert('activities', activity);
    } else if (teamId) {
      const db = tadaDb.teams;
      return db.insert('activities', { ...activity, team_id: teamId });
    } else {
      const db = tadaDb.user(userId);
      return db.insert('activities', activity);
    }
  }
};