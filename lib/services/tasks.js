import { tadaDb } from '../database/tada-db.js';

/**
 * Task Service
 * Handles all task-related business logic including projects (unified architecture)
 * @module TaskService
 */
export const taskService = {
  /**
   * Get tasks for user with filtering and sorting
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @param {string} [options.projectId] - Filter by parent project
   * @param {string} [options.status] - Filter by status
   * @param {string} [options.priority] - Filter by priority  
   * @param {string} [options.orderBy='created_at'] - Sort field
   * @param {string} [options.direction='desc'] - Sort direction
   * @param {number} [options.limit] - Max results
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of tasks
   */
  async getTasks(userId, options = {}) {
    const { projectId, status, priority, orderBy = 'created_at', direction = 'desc', limit, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = {};
    if (projectId) where.parent_id = projectId;
    if (status) where.status = status;
    if (priority) where.priority = priority;

    return db.select('tasks', {
      where,
      orderBy: { [orderBy]: direction },
      limit
    });
  },

  /**
   * Get single task by ID
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object|null>} Task object or null
   */
  async getTask(userId, taskId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.selectOne('tasks', { where: { id: taskId } });
  },

  /**
   * Create new task
   * @param {string} userId - User ID
   * @param {Object} taskData - Task data
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created task
   */
  async createTask(userId, taskData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const task = {
      id: uuidv7(),
      ...taskData,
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

    db.insert('tasks', task);
    return task;
  },

  /**
   * Update task
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} updates - Fields to update
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Updated task
   */
  async updateTask(userId, taskId, updates, context = {}) {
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

    db.update('tasks', updateData, { id: taskId });
    return db.selectOne('tasks', { where: { id: taskId } });
  },

  /**
   * Delete task
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [context] - Database context
   * @returns {Promise<boolean>} Success status
   */
  async deleteTask(userId, taskId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.delete('tasks', { id: taskId });
    return result.changes > 0;
  },

  /**
   * Get task hierarchy (parent and children)
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Hierarchy data
   */
  async getTaskHierarchy(userId, taskId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const task = db.selectOne('tasks', { where: { id: taskId } });
    const children = db.select('tasks', { 
      where: { parent_id: taskId },
      orderBy: { position: 'asc' }
    });

    let parent = null;
    if (task?.parent_id) {
      parent = db.selectOne('tasks', { where: { id: task.parent_id } });
    }

    return { task, parent, children };
  }
};