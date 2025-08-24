import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Time tracking service layer
 * Business logic for time sessions and running timers
 */
export const timeTrackingService = {
  /**
   * Start timer for task
   */
  async startTimer(userId, taskId, options = {}) {
    const { teamId, orgId, description } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      // Check if timer is already running for this task
      const existingTimer = await db.selectOne('running_timers',
        `SELECT * FROM running_timers 
         WHERE task_id = @taskId AND ${orgId || teamId ? 'user_id = @userId' : '1=1'}`,
        { taskId, userId: orgId || teamId ? userId : undefined }
      );
      
      if (existingTimer) {
        throw new Error('Timer is already running for this task');
      }
      
      const timerId = uuidv7();
      const timerData = {
        id: timerId,
        task_id: taskId,
        start_time: new Date().toISOString(),
        description: description || null
      };
      
      // Add user_id for org/team timers
      if (orgId || teamId) {
        timerData.user_id = userId;
      }
      
      await db.insert('running_timers', timerData);
      
      return this.getRunningTimer(userId, timerId, options);
    });
  },

  /**
   * Stop timer and create time session
   */
  async stopTimer(userId, taskId, options = {}) {
    const { teamId, orgId, description, hourlyRate } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      // Find running timer
      const timer = await db.selectOne('running_timers',
        `SELECT * FROM running_timers 
         WHERE task_id = @taskId AND ${orgId || teamId ? 'user_id = @userId' : '1=1'}`,
        { taskId, userId: orgId || teamId ? userId : undefined }
      );
      
      if (!timer) {
        throw new Error('No running timer found for this task');
      }
      
      const endTime = new Date();
      const startTime = new Date(timer.start_time);
      const durationSeconds = Math.floor((endTime - startTime) / 1000);
      
      // Create time session
      const sessionId = uuidv7();
      const sessionData = {
        id: sessionId,
        task_id: taskId,
        start_time: timer.start_time,
        end_time: endTime.toISOString(),
        duration_seconds: durationSeconds,
        description: description || timer.description,
        hourly_rate: hourlyRate || null,
        created_at: new Date().toISOString()
      };
      
      // Add user_id for org/team sessions
      if (orgId || teamId) {
        sessionData.user_id = userId;
      }
      
      await db.insert('time_sessions', sessionData);
      
      // Remove running timer
      await db.delete('running_timers', { id: timer.id });
      
      return this.getTimeSession(userId, sessionId, options);
    });
  },

  /**
   * Get running timer for task
   */
  async getRunningTimer(userId, timerId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = 'SELECT * FROM running_timers WHERE id = @timerId';
    return db.selectOne('running_timers', sql, { timerId });
  },

  /**
   * Get all running timers for user
   */
  async getRunningTimers(userId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      SELECT rt.*, t.title as task_title, t.project_id
      FROM running_timers rt
      LEFT JOIN ${orgId ? 'org_tasks' : teamId ? 'tasks' : 'tasks'} t ON rt.task_id = t.id
      ${orgId || teamId ? 'WHERE rt.user_id = @userId' : ''}
      ORDER BY rt.start_time DESC
    `;
    
    return db.select('running_timers', sql, 
      orgId || teamId ? { userId } : {}
    );
  },

  /**
   * Cancel running timer without creating session
   */
  async cancelTimer(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const result = await db.delete('running_timers', {
      task_id: taskId,
      ...(orgId || teamId ? { user_id: userId } : {})
    });
    
    return {
      cancelled: result.changes > 0
    };
  },

  /**
   * Get time sessions for task
   */
  async getTaskTimeSessions(userId, taskId, options = {}) {
    const { teamId, orgId, limit = 50 } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      SELECT * FROM time_sessions 
      WHERE task_id = @taskId 
      ${orgId || teamId ? 'AND user_id = @userId' : ''}
      ORDER BY start_time DESC 
      LIMIT @limit
    `;
    
    return db.select('time_sessions', sql, {
      taskId,
      ...(orgId || teamId ? { userId } : {}),
      limit
    });
  },

  /**
   * Get time sessions for project
   */
  async getProjectTimeSessions(userId, projectId, options = {}) {
    const { teamId, orgId, limit = 100 } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const taskTable = orgId ? 'org_tasks' : 'tasks';
    const sql = `
      SELECT ts.*, t.title as task_title, t.project_id
      FROM time_sessions ts
      JOIN ${taskTable} t ON ts.task_id = t.id
      WHERE t.project_id = @projectId
      ${orgId || teamId ? 'AND ts.user_id = @userId' : ''}
      ORDER BY ts.start_time DESC 
      LIMIT @limit
    `;
    
    return db.select('time_sessions', sql, {
      projectId,
      ...(orgId || teamId ? { userId } : {}),
      limit
    });
  },

  /**
   * Get single time session
   */
  async getTimeSession(userId, sessionId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = 'SELECT * FROM time_sessions WHERE id = @sessionId';
    return db.selectOne('time_sessions', sql, { sessionId });
  },

  /**
   * Update time session
   */
  async updateTimeSession(userId, sessionId, updates, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const allowedFields = ['description', 'hourly_rate', 'start_time', 'end_time'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        updateData[field] = updates[field];
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    // Recalculate duration if times changed
    if (updateData.start_time || updateData.end_time) {
      const session = await this.getTimeSession(userId, sessionId, options);
      if (!session) {
        throw new Error('Time session not found');
      }
      
      const startTime = new Date(updateData.start_time || session.start_time);
      const endTime = new Date(updateData.end_time || session.end_time);
      updateData.duration_seconds = Math.floor((endTime - startTime) / 1000);
    }
    
    const result = await db.update('time_sessions', updateData, { id: sessionId });
    
    if (result.changes === 0) {
      throw new Error('Time session not found or no changes made');
    }
    
    return this.getTimeSession(userId, sessionId, options);
  },

  /**
   * Delete time session
   */
  async deleteTimeSession(userId, sessionId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const result = await db.delete('time_sessions', { id: sessionId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Get time tracking statistics
   */
  async getTimeStats(userId, options = {}) {
    const { teamId, orgId, projectId, taskId, startDate, endDate } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    let whereConditions = [];
    const params = {};
    
    if (projectId) {
      const taskTable = orgId ? 'org_tasks' : 'tasks';
      whereConditions.push(`task_id IN (SELECT id FROM ${taskTable} WHERE project_id = @projectId)`);
      params.projectId = projectId;
    }
    
    if (taskId) {
      whereConditions.push('task_id = @taskId');
      params.taskId = taskId;
    }
    
    if (orgId || teamId) {
      whereConditions.push('user_id = @userId');
      params.userId = userId;
    }
    
    if (startDate) {
      whereConditions.push('start_time >= @startDate');
      params.startDate = startDate;
    }
    
    if (endDate) {
      whereConditions.push('end_time <= @endDate');
      params.endDate = endDate;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    const sql = `
      SELECT 
        COUNT(*) as total_sessions,
        SUM(duration_seconds) as total_seconds,
        AVG(duration_seconds) as avg_session_seconds,
        MIN(duration_seconds) as min_session_seconds,
        MAX(duration_seconds) as max_session_seconds,
        SUM(CASE WHEN hourly_rate IS NOT NULL THEN (duration_seconds / 3600.0) * hourly_rate ELSE 0 END) as total_earnings
      FROM time_sessions
      ${whereClause}
    `;
    
    const stats = await db.selectOne('time_sessions', sql, params);
    
    return {
      ...stats,
      total_hours: stats.total_seconds ? (stats.total_seconds / 3600).toFixed(2) : 0,
      avg_session_hours: stats.avg_session_seconds ? (stats.avg_session_seconds / 3600).toFixed(2) : 0
    };
  },

  /**
   * Get time tracking report with breakdown
   */
  async getTimeReport(userId, options = {}) {
    const { teamId, orgId, projectId, startDate, endDate, groupBy = 'day' } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    let whereConditions = [];
    const params = {};
    
    if (projectId) {
      const taskTable = orgId ? 'org_tasks' : 'tasks';
      whereConditions.push(`ts.task_id IN (SELECT id FROM ${taskTable} WHERE project_id = @projectId)`);
      params.projectId = projectId;
    }
    
    if (orgId || teamId) {
      whereConditions.push('ts.user_id = @userId');
      params.userId = userId;
    }
    
    if (startDate) {
      whereConditions.push('ts.start_time >= @startDate');
      params.startDate = startDate;
    }
    
    if (endDate) {
      whereConditions.push('ts.end_time <= @endDate');
      params.endDate = endDate;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    let dateFormat;
    switch (groupBy) {
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00:00';
        break;
      case 'week':
        dateFormat = '%Y-W%W';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }
    
    const taskTable = orgId ? 'org_tasks' : 'tasks';
    const sql = `
      SELECT 
        strftime('${dateFormat}', ts.start_time) as period,
        COUNT(*) as sessions,
        SUM(ts.duration_seconds) as total_seconds,
        SUM(CASE WHEN ts.hourly_rate IS NOT NULL THEN (ts.duration_seconds / 3600.0) * ts.hourly_rate ELSE 0 END) as earnings,
        COUNT(DISTINCT ts.task_id) as unique_tasks,
        COUNT(DISTINCT t.project_id) as unique_projects
      FROM time_sessions ts
      LEFT JOIN ${taskTable} t ON ts.task_id = t.id
      ${whereClause}
      GROUP BY strftime('${dateFormat}', ts.start_time)
      ORDER BY period DESC
    `;
    
    const report = await db.select('time_sessions', sql, params);
    
    return report.map(row => ({
      ...row,
      total_hours: (row.total_seconds / 3600).toFixed(2)
    }));
  }
};