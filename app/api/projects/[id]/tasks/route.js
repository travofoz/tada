import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * GET /api/projects/[id]/tasks
 * Get all tasks for a project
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
      'SELECT * FROM todos WHERE project_id = ? ORDER BY status, priority DESC, created_at',
      [projectId]
    );

    // Parse JSON fields for each task
    const parsedTasks = tasks.map(task => ({
      ...task,
      tags: task.tags ? JSON.parse(task.tags) : []
    }));

    return NextResponse.json({ tasks: parsedTasks });

  } catch (error) {
    console.error('Project tasks GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}