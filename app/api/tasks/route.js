import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { todoDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/tasks
 * Get tasks for the authenticated user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');

    const filters = {};
    if (projectId) filters.projectId = projectId;
    if (status) filters.status = status;

    const tasks = todoDb.getByUser(session.user.id, filters);

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error('Tasks GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/tasks
 * Create a new task
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      description,
      projectId,
      categoryId,
      parentId,
      status = 'pending',
      priority = 'medium',
      dueDate,
      estimatedHours,
      hourlyRate,
      trackTime = false,
      tags = []
    } = body;

    // Validate required fields
    if (!title?.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const taskId = uuidv7();
    
    // Create task
    todoDb.create({
      id: taskId,
      userId: session.user.id,
      projectId: projectId || null,
      categoryId: categoryId || null,
      parentId: parentId || null,
      title: title.trim(),
      description: description || null,
      content: null, // For rich content later
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'created',
      resourceType: 'todo',
      resourceId: taskId,
      teamId: null, // Will add team context later
      metadata: { title: title.trim(), status, priority }
    });

    // Get the created task
    const task = todoDb.getByUser(session.user.id, {}).find(t => t.id === taskId);

    return NextResponse.json({ 
      task,
      message: 'Task created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Tasks POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}