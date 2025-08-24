import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { taskService } from '@/lib/services/tasks';
import { projectService } from '@/lib/services/projects';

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

    // Verify project access
    const project = await projectService.getProject(session.user.id, projectId, {
      teamId: options.teamId,
      orgId: options.orgId
    });
    
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get all tasks for this project
    const tasks = await taskService.getProjectTasks(session.user.id, projectId, options);

    return NextResponse.json({ tasks });

  } catch (error) {
    console.error('Project tasks GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}