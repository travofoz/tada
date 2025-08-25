import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

/**
 * @tool getProjectTasks
 * @description Get all tasks for a specific project
 * @param {string} projectId - Project ID (from URL path)
 * @param {string} [status] - Filter by task status (pending, active, completed, archived)
 * @param {string} [priority] - Filter by task priority (low, medium, high, urgent)
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, title, due_date, priority)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Max results to return
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { tasks: Array }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const { searchParams } = new URL(request.url);
    
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'),
      status: searchParams.get('status'),
      priority: searchParams.get('priority'),
      orderBy: searchParams.get('orderBy') || 'created_at',
      direction: searchParams.get('direction') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null
    };

    // Get project tasks from unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Verify project exists and user has access
    const project = userDb.selectOne('tasks', { 
      where: { id: projectId, is_project: true }
    });
    
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    
    // Build where conditions for tasks
    const where = { parent_id: projectId };
    if (options.status) where.status = options.status;
    if (options.priority) where.priority = options.priority;
    
    // Get tasks under this project
    const tasks = userDb.select('tasks', {
      where,
      orderBy: { [options.orderBy]: options.direction },
      limit: options.limit
    }).map(task => ({
      ...task,
      tags: JSON.parse(task.tags || '[]'),
      checklist: JSON.parse(task.checklist || '[]'),
      settings: JSON.parse(task.settings || '{}'),
      metadata: JSON.parse(task.metadata || '{}')
    }));
    
    return NextResponse.json({ tasks });

  } catch (error) {
    console.error('Project tasks GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}