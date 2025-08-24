import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { taskService } from '@/lib/services/tasks';

/**
 * @tool getSubtasks
 * @description Get direct child tasks (subtasks) of a parent task
 * @param {string} taskId - Parent task ID (from URL path)
 * @param {string} [status] - Filter by status (pending, active, completed, archived)
 * @param {string} [priority] - Filter by priority (low, medium, high, urgent)
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, title, due_date, position)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Maximum number of subtasks to return
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { subtasks: Array, total: number, parentTask: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: parentId } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'),
      parentId,
      status: searchParams.get('status'),
      priority: searchParams.get('priority'),
      orderBy: searchParams.get('orderBy') || 'position',
      direction: searchParams.get('direction') || 'asc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null
    };

    // Verify parent task exists and user has access
    const parentTask = await taskService.getTask(session.user.id, parentId, {
      teamId: options.teamId,
      orgId: options.orgId
    });

    if (!parentTask) {
      return NextResponse.json({ error: 'Parent task not found or access denied' }, { status: 404 });
    }

    // Get subtasks
    const subtasks = await taskService.getTasks(session.user.id, parentTask.project_id, options);

    return NextResponse.json({
      subtasks,
      total: subtasks.length,
      parentTask
    });

  } catch (error) {
    console.error('Subtasks GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createSubtask
 * @description Create a new subtask under a parent task
 * @param {string} parentId - Parent task ID (from URL path)
 * @param {string} title - Subtask title (required)
 * @param {string} [description] - Subtask description
 * @param {string} [status] - Task status (pending, active, completed, archived)
 * @param {string} [priority] - Task priority (low, medium, high, urgent)
 * @param {string} [dueDate] - Task due date (ISO string)
 * @param {number} [estimatedHours] - Estimated hours to complete
 * @param {number} [hourlyRate] - Hourly rate for billing
 * @param {boolean} [trackTime] - Whether to track time for this task
 * @param {string[]} [tags] - Task tags
 * @param {number} [position] - Position in subtask list
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { subtask: Object, parentTask: Object, message: string }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: parentId } = params;
    const body = await request.json();
    const { teamId, orgId, ...taskData } = body;
    const options = { teamId, orgId };

    // Verify parent task exists and user has access
    const parentTask = await taskService.getTask(session.user.id, parentId, options);
    if (!parentTask) {
      return NextResponse.json({ error: 'Parent task not found or access denied' }, { status: 404 });
    }

    // Create subtask with parent info
    const subtaskData = {
      ...taskData,
      parentId,
      projectId: parentTask.project_id
    };

    const subtask = await taskService.createTask(session.user.id, subtaskData, options);

    return NextResponse.json({
      subtask,
      parentTask,
      message: 'Subtask created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Subtasks POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}