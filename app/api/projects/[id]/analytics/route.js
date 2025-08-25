import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';
import { timeTrackingService } from '@/lib/services/timetracking';

/**
 * @tool getProjectAnalytics
 * @description Get comprehensive analytics for a project
 * @param {string} id - Project ID
 * @param {string} [teamId] - Team ID for team project
 * @param {string} [orgId] - Organization ID for org project
 * @param {string} [period] - Time period for analytics (week, month, quarter, year)
 * @returns {Object} { metrics: Array, burndown: Array, team: Array, insights: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    const period = searchParams.get('period') || 'month';

    const options = { teamId, orgId };

    // Get project analytics using unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Get project with access check
    const project = userDb.selectOne('tasks', {
      where: { id: projectId, is_project: true }
    });
    
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Hydrate project JSON fields
    project.tags = JSON.parse(project.tags || '[]');
    project.settings = JSON.parse(project.settings || '{}');
    project.metadata = JSON.parse(project.metadata || '{}');

    // Get all tasks for this project (including completed and archived)
    const tasks = userDb.select('tasks', {
      where: { parent_id: projectId },
      orderBy: { created_at: 'ASC' }
    }).map(task => ({
      ...task,
      tags: JSON.parse(task.tags || '[]'),
      checklist: JSON.parse(task.checklist || '[]'),
      settings: JSON.parse(task.settings || '{}'),
      metadata: JSON.parse(task.metadata || '{}')
    }));

    // Get time tracking data
    const timeStats = await timeTrackingService.getTimeStats(session.user.id, {
      ...options,
      projectId
    });

    // Calculate comprehensive analytics
    const analytics = calculateProjectAnalytics(tasks, project, timeStats, period);

    return NextResponse.json(analytics);

  } catch (error) {
    console.error('Project analytics GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function calculateProjectAnalytics(tasks, project, timeStats = {}, period = 'month') {
  const now = new Date();
  const projectStart = new Date(project.created_at);
  const daysActive = Math.ceil((now - projectStart) / (1000 * 60 * 60 * 24));

  // Basic metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed' || t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const pendingTasks = tasks.filter(t => ['pending', 'to_do', 'backlog'].includes(t.status)).length;
  const blockedTasks = tasks.filter(t => t.status === 'blocked').length;

  // Time metrics from time tracking service and task estimates
  const totalEstimatedHours = tasks.reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0);
  const actualHours = parseFloat(timeStats.total_hours) || 0;
  const completedHours = tasks
    .filter(t => t.status === 'completed' || t.status === 'done')
    .reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0);
  const remainingHours = totalEstimatedHours - completedHours;

  // Velocity calculations (tasks per week)
  const weeksActive = Math.max(1, Math.ceil(daysActive / 7));
  const velocity = Math.round((completedTasks / weeksActive) * 10) / 10;

  // Burndown data (4 weeks)
  const burndownData = [];
  for (let i = 4; i >= 1; i--) {
    const weekStart = new Date(now - i * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const tasksCreatedByWeek = tasks
      .filter(t => new Date(t.created_at) <= weekEnd)
      .reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 1), 0);
    
    const tasksCompletedByWeek = tasks
      .filter(t => (t.status === 'completed' || t.status === 'done') && 
                   t.updated_at && 
                   new Date(t.updated_at) <= weekEnd)
      .reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 1), 0);
    
    burndownData.push({
      week: 5 - i,
      planned: Math.max(0, tasksCreatedByWeek - tasksCompletedByWeek),
      actual: tasksCompletedByWeek
    });
  }

  // Activity heatmap (last 12 weeks, 7 days each)
  const heatmapData = [];
  for (let weekIndex = 11; weekIndex >= 0; weekIndex--) {
    const week = [];
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const targetDate = new Date(now - (weekIndex * 7 + (6 - dayIndex)) * 24 * 60 * 60 * 1000);
      const dayStart = new Date(targetDate.setHours(0, 0, 0, 0));
      const dayEnd = new Date(targetDate.setHours(23, 59, 59, 999));
      
      const tasksCompleted = tasks.filter(t => {
        if (!(t.status === 'completed' || t.status === 'done') || !t.updated_at) return false;
        const completedDate = new Date(t.updated_at);
        return completedDate >= dayStart && completedDate <= dayEnd;
      }).length;
      
      week.push(Math.min(tasksCompleted, 5));
    }
    heatmapData.push(week);
  }

  // Priority distribution
  const priorityStats = {
    urgent: tasks.filter(t => t.priority === 'urgent').length,
    high: tasks.filter(t => t.priority === 'high').length,
    medium: tasks.filter(t => t.priority === 'medium').length,
    low: tasks.filter(t => t.priority === 'low').length
  };

  // Time distribution by task type (inferred from titles)
  const timeDistribution = {
    development: tasks.filter(t => t.title?.toLowerCase().match(/develop|code|implement|build|create/)).reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0),
    design: tasks.filter(t => t.title?.toLowerCase().match(/design|ui|ux|layout|style|theme/)).reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0),
    testing: tasks.filter(t => t.title?.toLowerCase().match(/test|qa|bug|fix|debug/)).reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0),
    documentation: tasks.filter(t => t.title?.toLowerCase().match(/doc|readme|comment|guide/)).reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0),
    meetings: Math.round(totalEstimatedHours * 0.1), // Assume 10% for meetings
  };

  // Project health score (0-100)
  let healthScore = 100;
  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const velocityHealth = Math.min(100, velocity * 20); // Velocity of 5+ = perfect
  const blockedPenalty = blockedTasks * 10; // -10 points per blocked task
  
  healthScore = Math.round(
    (completionRate * 0.4) + 
    (velocityHealth * 0.3) + 
    (30) - // Base health
    blockedPenalty
  );
  healthScore = Math.max(0, Math.min(100, healthScore));

  // Efficiency calculation (estimated vs actual)
  const estimationAccuracy = totalEstimatedHours > 0 && actualHours > 0 ? 
    Math.round((1 - Math.abs(totalEstimatedHours - actualHours) / totalEstimatedHours) * 100) : 95;
  const avgTaskTime = completedTasks > 0 ? (actualHours / completedTasks) : 0;
  const efficiency = estimationAccuracy;

  // Risk assessment
  let riskLevel = 'Low';
  if (blockedTasks > 2 || velocity < 1) riskLevel = 'High';
  else if (blockedTasks > 0 || velocity < 2) riskLevel = 'Medium';

  return {
    // Key metrics for cards
    metrics: [
      { 
        metric: { title: 'Velocity', description: 'Tasks completed per week' },
        value: velocity.toString(),
        change: velocity > 2 ? '+15%' : velocity > 1 ? '+5%' : '-10%',
        trend: velocity > 2 ? 'up' : velocity > 1 ? 'up' : 'down'
      },
      { 
        metric: { title: 'Completion Rate', description: 'Tasks completed vs total' },
        value: Math.round(completionRate) + '%',
        change: completionRate > 70 ? '+8%' : completionRate > 50 ? '+2%' : '-5%',
        trend: completionRate > 50 ? 'up' : 'down'
      },
      { 
        metric: { title: 'Efficiency', description: 'Time estimation accuracy' },
        value: efficiency + '%',
        change: efficiency > 90 ? '+12%' : efficiency > 70 ? '+5%' : '-8%',
        trend: efficiency > 80 ? 'up' : 'down'
      },
      { 
        metric: { title: 'Health Score', description: 'Overall project health' },
        value: healthScore,
        change: healthScore > 80 ? 'Excellent' : healthScore > 60 ? 'Good' : 'Needs Attention',
        trend: healthScore > 70 ? 'up' : 'down'
      }
    ],

    // Burndown chart data
    burndown: burndownData,

    // Team performance (simplified for single user)
    team: [{
      id: 1,
      name: 'Project Owner',
      role: 'Developer',
      tasksCompleted: completedTasks,
      totalTasks: totalTasks,
      hoursLogged: completedHours
    }],

    // Time distribution
    timeDistribution,

    // Activity heatmap
    heatmap: heatmapData,

    // Additional insights
    insights: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      blockedTasks,
      totalEstimatedHours,
      completedHours,
      actualHours: parseFloat(actualHours),
      totalSessions: timeStats.total_sessions || 0,
      totalEarnings: timeStats.total_earnings || 0,
      remainingHours,
      velocity,
      completionRate: Math.round(completionRate),
      efficiency,
      healthScore,
      riskLevel,
      priorityStats,
      daysActive,
      averageTaskSize: totalTasks > 0 ? Math.round(totalEstimatedHours / totalTasks) : 0
    }
  };
}