import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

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

    // Get task from unified architecture
    const userDb = tadaDb.user(session.user.id);
    const task = userDb.selectOne('tasks', { where: { id } });
    
    if (task) {
      // Hydrate JSON fields
      task.tags = JSON.parse(task.tags || '[]');
      task.checklist = JSON.parse(task.checklist || '[]');
      task.settings = JSON.parse(task.settings || '{}');
      task.metadata = JSON.parse(task.metadata || '{}');
    }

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

    // Update task in unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Prepare update data
    const updateData = { ...taskUpdates, updated_at: new Date().toISOString() };
    
    // Handle JSON fields
    if (taskUpdates.tags) updateData.tags = JSON.stringify(taskUpdates.tags);
    if (taskUpdates.checklist) updateData.checklist = JSON.stringify(taskUpdates.checklist);
    if (taskUpdates.settings) updateData.settings = JSON.stringify(taskUpdates.settings);
    if (taskUpdates.metadata) updateData.metadata = JSON.stringify(taskUpdates.metadata);
    
    userDb.update('tasks', updateData, { id });
    
    // Get updated task
    const task = userDb.selectOne('tasks', { where: { id } });
    if (task) {
      task.tags = JSON.parse(task.tags || '[]');
      task.checklist = JSON.parse(task.checklist || '[]');
      task.settings = JSON.parse(task.settings || '{}');
      task.metadata = JSON.parse(task.metadata || '{}');
    }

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

    // Delete task from unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Check if task exists first
    const existingTask = userDb.selectOne('tasks', { where: { id } });
    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    
    // Delete task (CASCADE will handle children)
    const result = userDb.delete('tasks', { id });
    
    if (result.changes === 0) {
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