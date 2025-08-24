import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { taskService } from '@/lib/services/tasks';

/**
 * @tool getTasks
 * @description Get tasks for the authenticated user
 * @param {string} [projectId] - Filter by project ID
 * @param {string} [status] - Filter by status (pending, active, completed, archived)
 * @param {string} [priority] - Filter by priority (low, medium, high, urgent)
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, title, due_date)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Max results to return
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { tasks: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'),
      projectId: searchParams.get('projectId'),
      status: searchParams.get('status'),
      priority: searchParams.get('priority'),
      orderBy: searchParams.get('orderBy') || 'created_at',
      direction: searchParams.get('direction') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null
    };

    const tasks = await taskService.getTasks(session.user.id, options.projectId, options);
    return NextResponse.json({ tasks, total: tasks.length });

  } catch (error) {
    console.error('Tasks GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createTask
 * @description Create a new task
 * @param {string} title - Task title (required)
 * @param {string} [description] - Task description
 * @param {string} [projectId] - Project ID to assign task to
 * @param {string} [parentId] - Parent task ID for subtasks
 * @param {string} [status] - Task status (pending, active, completed, archived)
 * @param {string} [priority] - Task priority (low, medium, high, urgent)
 * @param {string} [dueDate] - Task due date (ISO string)
 * @param {number} [estimatedHours] - Estimated hours to complete
 * @param {number} [hourlyRate] - Hourly rate for billing
 * @param {boolean} [trackTime] - Whether to track time for this task
 * @param {string[]} [tags] - Task tags
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { task: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { teamId, orgId, ...taskData } = body;
    const options = { teamId, orgId };

    const task = await taskService.createTask(session.user.id, taskData, options);

    return NextResponse.json({
      task,
      message: 'Task created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Tasks POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}