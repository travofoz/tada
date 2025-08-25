import { tadaDb } from '../database/tada-db.js';

/**
 * Time Tracking Service
 * Handles all time tracking and timer business logic
 * @module TimeTrackingService
 */
export const timeTrackingService = {
  /**
   * Get running timers for user/team/org
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of running timers
   */
  async getRunningTimers(userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (orgId) {
      const db = tadaDb.org(orgId);
      return db.select('running_timers', {
        orderBy: { start_time: 'desc' }
      });
    } else if (teamId) {
      const db = tadaDb.teams;
      return db.select('running_timers', {
        where: { team_id: teamId },
        orderBy: { start_time: 'desc' }
      });
    } else {
      const db = tadaDb.user(userId);
      return db.select('running_timers', {
        orderBy: { start_time: 'desc' }
      });
    }
  },

  /**
   * Start timer for a task
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID to start timer for
   * @param {Object} [options] - Timer options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {string} [options.description] - Timer description
   * @param {number} [options.hourlyRate] - Billing rate
   * @returns {Promise<Object>} Started timer object
   */
  async startTimer(userId, taskId, options = {}) {
    const { teamId, orgId, description, hourlyRate } = options;
    const { uuidv7 } = require('uuidv7');
    
    const timer = {
      id: uuidv7(),
      task_id: taskId,
      start_time: new Date().toISOString(),
      description: description || null
    };

    if (orgId) {
      const db = tadaDb.org(orgId);
      db.insert('running_timers', timer);
    } else if (teamId) {
      const db = tadaDb.teams;
      db.insert('running_timers', { ...timer, team_id: teamId });
    } else {
      const db = tadaDb.user(userId);
      db.insert('running_timers', timer);
    }

    return timer;
  },

  /**
   * Stop timer and create time session
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID to stop timer for
   * @param {Object} [options] - Stop options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {string} [options.description] - Final description
   * @param {number} [options.hourlyRate] - Final billing rate
   * @returns {Promise<Object>} Created time session
   * @throws {Error} When no running timer found
   */
  async stopTimer(userId, taskId, options = {}) {
    const { teamId, orgId, description, hourlyRate } = options;
    const { uuidv7 } = require('uuidv7');
    
    // Find running timer
    let runningTimer = null;
    let db = null;

    if (orgId) {
      db = tadaDb.org(orgId);
      runningTimer = db.selectOne('running_timers', {
        where: { task_id: taskId }
      });
    } else if (teamId) {
      db = tadaDb.teams;
      runningTimer = db.selectOne('running_timers', {
        where: { task_id: taskId, team_id: teamId }
      });
    } else {
      db = tadaDb.user(userId);
      runningTimer = db.selectOne('running_timers', {
        where: { task_id: taskId }
      });
    }

    if (!runningTimer) {
      throw new Error('No running timer found for this task');
    }

    // Calculate duration
    const startTime = new Date(runningTimer.start_time);
    const endTime = new Date();
    const durationSeconds = Math.floor((endTime - startTime) / 1000);

    // Create time session
    const session = {
      id: uuidv7(),
      task_id: taskId,
      start_time: runningTimer.start_time,
      end_time: endTime.toISOString(),
      duration_seconds: durationSeconds,
      description: description || runningTimer.description,
      hourly_rate: hourlyRate || null,
      created_at: endTime.toISOString()
    };

    // Save session and remove timer
    if (teamId) {
      db.insert('time_sessions', { ...session, team_id: teamId });
    } else {
      db.insert('time_sessions', session);
    }
    
    db.delete('running_timers', { id: runningTimer.id });

    return session;
  },

  /**
   * Get time sessions for task/project/user
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @param {string} [options.taskId] - Filter by task ID
   * @param {string} [options.projectId] - Filter by project ID
   * @param {string} [options.startDate] - Filter by start date
   * @param {string} [options.endDate] - Filter by end date
   * @param {number} [options.limit=100] - Max results to return
   * @returns {Promise<Array>} Array of time sessions
   */
  async getTimeSessions(userId, options = {}) {
    const { teamId, orgId, taskId, projectId, startDate, endDate, limit = 100 } = options;
    
    let db = null;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = {};
    if (taskId) where.task_id = taskId;
    if (teamId && !orgId) where.team_id = teamId;
    if (startDate) where['start_time'] = { '>=': startDate };
    if (endDate) where['end_time'] = { '<=': endDate };

    return db.select('time_sessions', {
      where,
      orderBy: { start_time: 'desc' },
      limit
    });
  }
};