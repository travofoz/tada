import { tadaDb } from '../database/tada-db.js';

/**
 * Project Service  
 * Handles all project-related business logic (projects are tasks with is_project = true)
 * @module ProjectService
 */
export const projectService = {
  /**
   * Get projects with filtering and sorting
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.status] - Filter by status
   * @param {string} [options.orderBy='created_at'] - Sort field
   * @param {string} [options.direction='desc'] - Sort direction
   * @param {number} [options.limit] - Max results to return
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of projects
   */
  async getProjects(userId, options = {}) {
    const { status, orderBy = 'created_at', direction = 'desc', limit, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = { is_project: true };
    if (status) where.status = status;

    return db.select('tasks', {
      where,
      orderBy: { [orderBy]: direction },
      limit
    });
  },

  /**
   * Get single project by ID
   * @param {string} userId - User ID
   * @param {string} projectId - Project ID
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object|null>} Project object or null
   */
  async getProject(userId, projectId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.selectOne('tasks', { 
      where: { id: projectId, is_project: true } 
    });
  },

  /**
   * Create new project
   * @param {string} userId - User ID
   * @param {Object} projectData - Project data
   * @param {string} projectData.title - Project title
   * @param {string} [projectData.description] - Project description
   * @param {string} [projectData.slug] - URL-friendly slug
   * @param {string} [projectData.color='#3b82f6'] - Project color
   * @param {string} [projectData.methodology='board'] - Project methodology
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object>} Created project
   */
  async createProject(userId, projectData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const project = {
      id: uuidv7(),
      ...projectData,
      is_project: true,
      color: projectData.color || '#3b82f6',
      methodology: projectData.methodology || 'board',
      status: projectData.status || 'pending',
      priority: projectData.priority || 'medium',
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

    db.insert('tasks', project);
    return project;
  },

  /**
   * Update project
   * @param {string} userId - User ID
   * @param {string} projectId - Project ID
   * @param {Object} updates - Fields to update
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object>} Updated project
   */
  async updateProject(userId, projectId, updates, context = {}) {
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

    db.update('tasks', updateData, { id: projectId });
    return db.selectOne('tasks', { where: { id: projectId } });
  },

  /**
   * Delete project and all its tasks
   * @param {string} userId - User ID
   * @param {string} projectId - Project ID
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<boolean>} Success status
   */
  async deleteProject(userId, projectId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    // Delete project and all child tasks (CASCADE handles this)
    const result = db.delete('tasks', { id: projectId });
    return result.changes > 0;
  },

  /**
   * Get project analytics
   * @param {string} userId - User ID
   * @param {string} projectId - Project ID
   * @param {Object} [context] - Database context
   * @param {string} [context.teamId] - Team context
   * @param {string} [context.orgId] - Organization context
   * @returns {Promise<Object>} Project analytics data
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

    // Get all tasks in project
    const tasks = db.select('tasks', {
      where: { parent_id: projectId }
    });

    // Get time sessions for project tasks
    const taskIds = tasks.map(t => t.id);
    const timeSessions = taskIds.length > 0 ? db.select('time_sessions', {
      where: { task_id: { 'IN': taskIds } }
    }) : [];

    // Calculate analytics
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const totalTime = timeSessions.reduce((sum, session) => sum + (session.duration_seconds || 0), 0);
    const estimatedTime = tasks.reduce((sum, task) => sum + (task.estimated_hours || 0), 0) * 3600;

    return {
      totalTasks,
      completedTasks,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
      totalTimeSeconds: totalTime,
      estimatedTimeSeconds: estimatedTime,
      timeEfficiency: estimatedTime > 0 ? (totalTime / estimatedTime) * 100 : 0,
      tasksBy: {
        status: this._groupBy(tasks, 'status'),
        priority: this._groupBy(tasks, 'priority')
      }
    };
  },

  /**
   * Helper method to group array by property
   * @private
   * @param {Array} array - Array to group
   * @param {string} property - Property to group by
   * @returns {Object} Grouped object
   */
  _groupBy(array, property) {
    return array.reduce((groups, item) => {
      const key = item[property] || 'none';
      groups[key] = (groups[key] || 0) + 1;
      return groups;
    }, {});
  }
};