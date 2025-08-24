import { tadaDb } from '@/lib/database/tada-db';
import { userResolver } from './user-resolver.js';

/**
 * Analytics service layer
 * Business logic for computing analytics and insights from project data
 */
export const analyticsService = {
  /**
   * Get comprehensive project analytics
   */
  async getProjectAnalytics(userId, projectId, options = {}) {
    const { teamId, orgId, days = 30 } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    // Task statistics
    const taskStats = await db.selectOne('tasks', `
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as active_tasks,
        COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked_tasks,
        COUNT(CASE WHEN due_date IS NOT NULL AND due_date < CURRENT_DATE AND status != 'completed' THEN 1 END) as overdue_tasks,
        COUNT(CASE WHEN created_at >= @cutoff THEN 1 END) as recent_tasks
      FROM tasks
      WHERE project_id = @projectId
    `, { projectId, cutoff });
    
    // Activity timeline (last 30 days)
    const activityTimeline = await db.select('tasks', `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as tasks_created,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as tasks_completed
      FROM tasks
      WHERE project_id = @projectId AND created_at >= @cutoff
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, { projectId, cutoff });
    
    // Task completion rate over time
    const completionRate = await db.selectOne('tasks', `
      SELECT 
        ROUND(
          (COUNT(CASE WHEN status = 'completed' THEN 1 END) * 100.0) / 
          NULLIF(COUNT(*), 0), 2
        ) as completion_percentage,
        AVG(
          CASE 
            WHEN status = 'completed' AND created_at IS NOT NULL AND updated_at IS NOT NULL
            THEN julianday(updated_at) - julianday(created_at)
            ELSE NULL 
          END
        ) as avg_completion_days
      FROM tasks
      WHERE project_id = @projectId
    `, { projectId });
    
    // Priority distribution
    const priorityDistribution = await db.select('tasks', `
      SELECT 
        priority,
        COUNT(*) as count,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
      FROM tasks
      WHERE project_id = @projectId
      GROUP BY priority
    `, { projectId });
    
    // Comment activity
    const commentStats = await db.selectOne('comments', `
      SELECT 
        COUNT(*) as total_comments,
        COUNT(CASE WHEN created_at >= @cutoff THEN 1 END) as recent_comments,
        COUNT(DISTINCT user_id) as unique_commenters
      FROM comments
      WHERE project_id = @projectId
    `, { projectId, cutoff });
    
    return {
      taskStats,
      activityTimeline,
      completionRate,
      priorityDistribution,
      commentStats,
      period: {
        days,
        from: cutoff,
        to: new Date().toISOString()
      }
    };
  },

  /**
   * Get user productivity metrics
   */
  async getUserProductivityMetrics(userId, options = {}) {
    const { teamId, orgId, days = 30 } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const metrics = await db.selectOne('tasks', `
      SELECT 
        COUNT(*) as tasks_created,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as tasks_completed,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as tasks_active,
        COUNT(CASE WHEN due_date IS NOT NULL AND due_date < CURRENT_DATE AND status != 'completed' THEN 1 END) as tasks_overdue,
        AVG(
          CASE 
            WHEN status = 'completed' AND created_at IS NOT NULL AND updated_at IS NOT NULL
            THEN julianday(updated_at) - julianday(created_at)
            ELSE NULL 
          END
        ) as avg_completion_time,
        COUNT(DISTINCT project_id) as projects_involved
      FROM tasks
      WHERE created_at >= @cutoff
    `, { cutoff });
    
    return {
      ...metrics,
      period: {
        days,
        from: cutoff,
        to: new Date().toISOString()
      }
    };
  },

  /**
   * Get team/organization performance metrics
   */
  async getTeamMetrics(userId, options = {}) {
    const { teamId, orgId, days = 30 } = options;
    
    if (!teamId && !orgId) {
      throw new Error('Team ID or Organization ID is required for team metrics');
    }
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    // Team task statistics
    const taskMetrics = await db.selectOne('tasks', `
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(DISTINCT assigned_user_id) as active_users,
        COUNT(DISTINCT project_id) as active_projects,
        AVG(
          CASE 
            WHEN status = 'completed' AND created_at IS NOT NULL AND updated_at IS NOT NULL
            THEN julianday(updated_at) - julianday(created_at)
            ELSE NULL 
          END
        ) as avg_completion_time
      FROM tasks
      WHERE created_at >= @cutoff
    `, { cutoff });
    
    // User productivity ranking
    const userRankings = await db.select('tasks', `
      SELECT 
        assigned_user_id as user_id,
        COUNT(*) as tasks_assigned,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as tasks_completed,
        ROUND(
          (COUNT(CASE WHEN status = 'completed' THEN 1 END) * 100.0) / 
          NULLIF(COUNT(*), 0), 2
        ) as completion_rate
      FROM tasks
      WHERE created_at >= @cutoff AND assigned_user_id IS NOT NULL
      GROUP BY assigned_user_id
      ORDER BY completion_rate DESC, tasks_completed DESC
    `, { cutoff });
    
    // Enrich with user info from system database
    const enrichedUserRankings = await userResolver.enrichWithUserInfo(userRankings);
    
    return {
      taskMetrics,
      userRankings: enrichedUserRankings,
      period: {
        days,
        from: cutoff,
        to: new Date().toISOString()
      }
    };
  },

  /**
   * Get project health score
   */
  async getProjectHealthScore(userId, projectId, options = {}) {
    const analytics = await this.getProjectAnalytics(userId, projectId, options);
    
    let score = 100;
    const factors = {};
    
    // Task completion rate (40% weight)
    const completionRate = analytics.completionRate.completion_percentage || 0;
    const completionScore = Math.min(completionRate, 100);
    factors.completion = { score: completionScore, weight: 0.4 };
    
    // Overdue tasks penalty (30% weight)
    const totalTasks = analytics.taskStats.total_tasks || 1;
    const overdueTasks = analytics.taskStats.overdue_tasks || 0;
    const overdueRate = (overdueTasks / totalTasks) * 100;
    const overdueScore = Math.max(100 - (overdueRate * 2), 0);
    factors.overdue = { score: overdueScore, weight: 0.3 };
    
    // Activity level (20% weight)
    const recentTasks = analytics.taskStats.recent_tasks || 0;
    const activityScore = Math.min((recentTasks / Math.max(totalTasks * 0.3, 1)) * 100, 100);
    factors.activity = { score: activityScore, weight: 0.2 };
    
    // Blocked tasks penalty (10% weight)
    const blockedTasks = analytics.taskStats.blocked_tasks || 0;
    const blockedRate = (blockedTasks / totalTasks) * 100;
    const blockedScore = Math.max(100 - (blockedRate * 3), 0);
    factors.blocked = { score: blockedScore, weight: 0.1 };
    
    // Calculate weighted score
    score = Object.values(factors).reduce((total, factor) => {
      return total + (factor.score * factor.weight);
    }, 0);
    
    // Determine health status
    let status = 'excellent';
    if (score < 80) status = 'good';
    if (score < 60) status = 'fair';
    if (score < 40) status = 'poor';
    if (score < 20) status = 'critical';
    
    return {
      score: Math.round(score),
      status,
      factors,
      recommendations: this.generateHealthRecommendations(factors, analytics)
    };
  },

  /**
   * Generate health recommendations based on metrics
   */
  generateHealthRecommendations(factors, analytics) {
    const recommendations = [];
    
    if (factors.completion.score < 70) {
      recommendations.push({
        type: 'completion',
        priority: 'high',
        message: 'Focus on completing existing tasks before creating new ones'
      });
    }
    
    if (factors.overdue.score < 60) {
      recommendations.push({
        type: 'overdue',
        priority: 'high',
        message: 'Address overdue tasks immediately to prevent project delays'
      });
    }
    
    if (factors.activity.score < 50) {
      recommendations.push({
        type: 'activity',
        priority: 'medium',
        message: 'Increase project activity with regular task creation and updates'
      });
    }
    
    if (factors.blocked.score < 70) {
      recommendations.push({
        type: 'blocked',
        priority: 'high',
        message: 'Resolve blocked tasks to maintain project momentum'
      });
    }
    
    return recommendations;
  },

  /**
   * Get project timeline and milestones
   */
  async getProjectTimeline(userId, projectId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const timeline = await db.select('tasks', `
      SELECT 
        DATE(created_at) as date,
        'task_created' as event_type,
        title as description,
        status,
        priority
      FROM tasks
      WHERE project_id = @projectId
      
      UNION ALL
      
      SELECT 
        DATE(updated_at) as date,
        'task_completed' as event_type,
        title as description,
        status,
        priority
      FROM tasks
      WHERE project_id = @projectId AND status = 'completed'
      
      ORDER BY date DESC, event_type
      LIMIT 100
    `, { projectId });
    
    return timeline;
  }
};