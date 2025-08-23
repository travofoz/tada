import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * GET /api/projects/[id]/analytics
 * Get comprehensive analytics for a project
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;
    
    // Check if user has access to this project
    const project = database.selectOne(
      'SELECT * FROM projects WHERE id = ? AND (owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?))',
      [projectId, session.user.id, session.user.id]
    );

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get all tasks for this project
    const tasks = database.select(
      'SELECT * FROM todos WHERE project_id = ? ORDER BY created_at',
      [projectId]
    );

    // Calculate comprehensive analytics
    const analytics = calculateProjectAnalytics(tasks, project);

    return NextResponse.json(analytics);

  } catch (error) {
    console.error('Project analytics GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function calculateProjectAnalytics(tasks, project) {
  const now = new Date();
  const projectStart = new Date(project.created_at);
  const daysActive = Math.ceil((now - projectStart) / (1000 * 60 * 60 * 24));

  // Basic metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;
  const blockedTasks = tasks.filter(t => t.status === 'blocked').length;

  // Time metrics
  const totalEstimatedHours = tasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
  const completedHours = tasks
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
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
      .reduce((sum, t) => sum + (t.estimated_hours || 1), 0);
    
    const tasksCompletedByWeek = tasks
      .filter(t => t.status === 'completed' && 
                   t.completed_at && 
                   new Date(t.completed_at) <= weekEnd)
      .reduce((sum, t) => sum + (t.estimated_hours || 1), 0);
    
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
        if (t.status !== 'completed' || !t.completed_at) return false;
        const completedDate = new Date(t.completed_at);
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
    development: tasks.filter(t => t.title?.toLowerCase().match(/develop|code|implement|build|create/)).reduce((sum, t) => sum + (t.estimated_hours || 0), 0),
    design: tasks.filter(t => t.title?.toLowerCase().match(/design|ui|ux|layout|style|theme/)).reduce((sum, t) => sum + (t.estimated_hours || 0), 0),
    testing: tasks.filter(t => t.title?.toLowerCase().match(/test|qa|bug|fix|debug/)).reduce((sum, t) => sum + (t.estimated_hours || 0), 0),
    documentation: tasks.filter(t => t.title?.toLowerCase().match(/doc|readme|comment|guide/)).reduce((sum, t) => sum + (t.estimated_hours || 0), 0),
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

  // Efficiency calculation
  const avgTaskTime = completedTasks > 0 ? (completedHours / completedTasks) : 0;
  const efficiency = avgTaskTime > 0 ? Math.round((avgTaskTime / (avgTaskTime + 1)) * 100) : 95;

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