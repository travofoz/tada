import { tadaDb } from '../database/tada-db.js';

/**
 * Analytics Service
 * Provides analytics and reporting across projects and tasks
 * @module AnalyticsService
 */
export const analyticsService = {
  /**
   * Get user dashboard analytics
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {string} [options.timeRange='30d'] - Time range (7d, 30d, 90d)
   * @returns {Promise<Object>} Analytics data
   */
  async getDashboardAnalytics(userId, options = {}) {
    const { teamId, orgId, timeRange = '30d' } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const timeRangeMap = { '7d': 7, '30d': 30, '90d': 90 };
    const days = timeRangeMap[timeRange] || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    // Get all tasks
    const allTasks = db.select('tasks', {});
    const projects = allTasks.filter(t => t.is_project);
    const tasks = allTasks.filter(t => !t.is_project);
    
    // Get recent activities
    const activities = db.select('activities', {
      where: { created_at: { '>=': startDate } },
      orderBy: { created_at: 'desc' },
      limit: 100
    });

    // Get time sessions
    const timeSessions = db.select('time_sessions', {
      where: { start_time: { '>=': startDate } }
    });

    return {
      overview: {
        totalProjects: projects.length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
        totalTimeHours: timeSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / 3600
      },
      tasksByStatus: this._groupBy(tasks, 'status'),
      tasksByPriority: this._groupBy(tasks, 'priority'),
      projectsByStatus: this._groupBy(projects, 'status'),
      recentActivity: activities.slice(0, 10),
      timeTracking: {
        totalSessions: timeSessions.length,
        totalHours: Math.round(timeSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / 36) / 100,
        averageSessionMinutes: timeSessions.length > 0 
          ? Math.round(timeSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / timeSessions.length / 60)
          : 0
      }
    };
  },

  /**
   * Get project analytics
   * @param {string} userId - User ID
   * @param {string} projectId - Project ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Project analytics
   */
  async getProjectAnalytics(userId, projectId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    // Get project and its tasks
    const project = db.selectOne('tasks', { where: { id: projectId, is_project: true } });
    if (!project) {
      throw new Error('Project not found');
    }

    const tasks = db.select('tasks', { where: { parent_id: projectId } });
    const taskIds = tasks.map(t => t.id);
    
    // Get time sessions for project tasks
    const timeSessions = taskIds.length > 0 ? db.select('time_sessions', {
      where: { task_id: { 'IN': taskIds } }
    }) : [];

    // Get comments for project tasks
    const comments = taskIds.length > 0 ? db.select('comments', {
      where: { task_id: { 'IN': taskIds } }
    }) : [];

    return {
      project,
      taskSummary: {
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        inProgress: tasks.filter(t => t.status === 'in_progress').length,
        pending: tasks.filter(t => t.status === 'pending').length
      },
      tasksByPriority: this._groupBy(tasks, 'priority'),
      timeTracking: {
        totalHours: Math.round(timeSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / 36) / 100,
        sessionCount: timeSessions.length,
        estimatedHours: tasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0)
      },
      engagement: {
        totalComments: comments.length,
        activeDiscussions: [...new Set(comments.map(c => c.task_id))].length
      }
    };
  },

  /**
   * Helper method to group array by property
   * @private
   */
  _groupBy(array, property) {
    return array.reduce((groups, item) => {
      const key = item[property] || 'none';
      groups[key] = (groups[key] || 0) + 1;
      return groups;
    }, {});
  }
};