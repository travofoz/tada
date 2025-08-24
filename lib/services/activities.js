import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';
import { userResolver } from './user-resolver.js';

/**
 * Activities service layer
 * Business logic for user and team activity tracking
 */
export const activityService = {
  /**
   * Get user activities
   */
  async getUserActivities(userId, options = {}) {
    const { limit = 50, actionType, resourceType } = options;
    
    const queryObj = {
      orderBy: { created_at: 'desc' },
      limit
    };
    
    if (actionType || resourceType) {
      queryObj.where = {};
      if (actionType) {
        queryObj.where.action_type = actionType;
      }
      if (resourceType) {
        queryObj.where.resource_type = resourceType;
      }
    }
    
    return tadaDb.user(userId).select('user_activities', queryObj);
  },

  /**
   * Get team activities
   */
  async getTeamActivities(teamId, options = {}) {
    const { limit = 50, actionType, resourceType } = options;
    
    const queryObj = {
      where: { team_id: teamId },
      orderBy: { created_at: 'desc' },
      limit
    };
    
    if (actionType) {
      queryObj.where.action_type = actionType;
    }
    
    if (resourceType) {
      queryObj.where.resource_type = resourceType;
    }
    
    const activities = await tadaDb.teams.select('team_activities', queryObj);
    
    // Enrich with user info
    return userResolver.enrichWithUserInfo(activities, 'actor_user_id');
  },

  /**
   * Get organization activities
   */
  async getOrgActivities(orgId, options = {}) {
    const { limit = 50, teamId, actionType, resourceType } = options;
    
    const queryObj = {
      orderBy: { created_at: 'desc' },
      limit
    };
    
    if (teamId || actionType || resourceType) {
      queryObj.where = {};
      if (teamId) {
        queryObj.where.team_id = teamId;
      }
      if (actionType) {
        queryObj.where.action_type = actionType;
      }
      if (resourceType) {
        queryObj.where.resource_type = resourceType;
      }
    }
    
    const activities = await tadaDb.org(orgId).select('org_activities', queryObj);
    
    // Enrich with user info
    return userResolver.enrichWithUserInfo(activities, 'actor_user_id');
  },

  /**
   * Create user activity
   */
  async createUserActivity(userId, activityData) {
    const {
      action_type,
      resource_type,
      resource_id,
      metadata = {}
    } = activityData;
    
    if (!action_type || !resource_type) {
      throw new Error('Action type and resource type are required');
    }
    
    const activityId = uuidv7();
    
    await tadaDb.user(userId).insert('user_activities', {
      id: activityId,
      actor_user_id: userId,
      action_type,
      resource_type,
      resource_id,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      created_at: new Date().toISOString()
    });
    
    return this.getUserActivity(userId, activityId);
  },

  /**
   * Create team activity
   */
  async createTeamActivity(userId, teamId, activityData) {
    const {
      action_type,
      resource_type,
      resource_id,
      metadata = {}
    } = activityData;
    
    if (!action_type || !resource_type) {
      throw new Error('Action type and resource type are required');
    }
    
    const activityId = uuidv7();
    
    await tadaDb.teams.insert('team_activities', {
      id: activityId,
      team_id: teamId,
      actor_user_id: userId,
      action_type,
      resource_type,
      resource_id,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      created_at: new Date().toISOString()
    });
    
    return this.getTeamActivity(teamId, activityId);
  },

  /**
   * Create organization activity
   */
  async createOrgActivity(userId, orgId, activityData) {
    const {
      team_id = null,
      action_type,
      resource_type,
      resource_id,
      metadata = {}
    } = activityData;
    
    if (!action_type || !resource_type) {
      throw new Error('Action type and resource type are required');
    }
    
    const activityId = uuidv7();
    
    await tadaDb.org(orgId).insert('org_activities', {
      id: activityId,
      team_id,
      actor_user_id: userId,
      action_type,
      resource_type,
      resource_id,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      created_at: new Date().toISOString()
    });
    
    return this.getOrgActivity(orgId, activityId);
  },

  /**
   * Get single user activity
   */
  async getUserActivity(userId, activityId) {
    return tadaDb.user(userId).selectOne('user_activities', {
      where: { id: activityId }
    });
  },

  /**
   * Get single team activity
   */
  async getTeamActivity(teamId, activityId) {
    return tadaDb.teams.selectOne('team_activities', {
      where: { id: activityId }
    });
  },

  /**
   * Get single organization activity
   */
  async getOrgActivity(orgId, activityId) {
    return tadaDb.org(orgId).selectOne('org_activities', {
      where: { id: activityId }
    });
  },

  /**
   * Get recent activity across all contexts
   */
  async getRecentActivity(userId, options = {}) {
    const { teamId, orgId, limit = 20 } = options;
    
    if (orgId) {
      return this.getOrgActivities(orgId, { limit });
    } else if (teamId) {
      return this.getTeamActivities(teamId, { limit });
    } else {
      return this.getUserActivities(userId, { limit });
    }
  },

  /**
   * Get activity statistics
   */
  async getActivityStats(userId, options = {}) {
    const { teamId, orgId, days = 7 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    if (orgId) {
      return tadaDb.org(orgId).selectOne('org_activities', `
        SELECT 
          COUNT(*) as total_activities,
          COUNT(DISTINCT actor_user_id) as unique_actors,
          COUNT(CASE WHEN action_type = 'created' THEN 1 END) as created_actions,
          COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updated_actions,
          COUNT(CASE WHEN action_type = 'completed' THEN 1 END) as completed_actions
        FROM org_activities
        WHERE created_at >= @cutoff
      `, { cutoff });
    } else if (teamId) {
      return tadaDb.teams.selectOne('team_activities', `
        SELECT 
          COUNT(*) as total_activities,
          COUNT(DISTINCT actor_user_id) as unique_actors,
          COUNT(CASE WHEN action_type = 'created' THEN 1 END) as created_actions,
          COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updated_actions,
          COUNT(CASE WHEN action_type = 'completed' THEN 1 END) as completed_actions
        FROM team_activities
        WHERE team_id = @teamId AND created_at >= @cutoff
      `, { teamId, cutoff });
    } else {
      return tadaDb.user(userId).selectOne('user_activities', `
        SELECT 
          COUNT(*) as total_activities,
          COUNT(CASE WHEN action_type = 'created' THEN 1 END) as created_actions,
          COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updated_actions,
          COUNT(CASE WHEN action_type = 'completed' THEN 1 END) as completed_actions
        FROM user_activities
        WHERE created_at >= @cutoff
      `, { cutoff });
    }
  }
};