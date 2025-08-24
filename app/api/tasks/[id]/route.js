import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { taskService } from '@/lib/services/tasks';

/**
 * @tool getTask
 * @description Get a specific task by ID
 * @param {string} id - Task ID
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { task: Object }
 */
export async function GET(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const task = await taskService.getTask(session.user.id, id, options);

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    return NextResponse.json({ task });
  } catch (error) {
    console.error('Task GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateTask
 * @description Update a specific task
 * @param {string} id - Task ID
 * @param {string} [title] - Task title
 * @param {string} [description] - Task description
 * @param {string} [status] - Task status (pending, active, completed, archived)
 * @param {string} [priority] - Task priority (low, medium, high, urgent)
 * @param {string} [dueDate] - Task due date (ISO string)
 * @param {number} [estimatedHours] - Estimated hours
 * @param {number} [hourlyRate] - Hourly rate
 * @param {boolean} [trackTime] - Whether to track time
 * @param {Array} [tags] - Task tags
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { task: Object, message: string }
 */
export async function PUT(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const body = await request.json();
    const { teamId, orgId, ...taskUpdates } = body;
    const options = { teamId, orgId };

    const task = await taskService.updateTask(session.user.id, id, taskUpdates, options);

    return NextResponse.json({ 
      task,
      message: 'Task updated successfully'
    });

  } catch (error) {
    console.error('Task PUT error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    if (error.message.includes('No valid fields')) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteTask
 * @description Delete a specific task
 * @param {string} id - Task ID
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { message: string }
 */
export async function DELETE(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const result = await taskService.deleteTask(session.user.id, id, options);
    
    if (!result.deleted) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Task deleted successfully'
    });

  } catch (error) {
    console.error('Task DELETE error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}