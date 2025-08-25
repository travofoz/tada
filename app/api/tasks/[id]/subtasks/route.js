import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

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

    // Get subtasks using unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Verify parent task exists and user has access
    const parentTask = userDb.selectOne('tasks', { where: { id: parentId } });
    if (!parentTask) {
      return NextResponse.json({ error: 'Parent task not found or access denied' }, { status: 404 });
    }

    // Hydrate parent task JSON fields
    parentTask.tags = JSON.parse(parentTask.tags || '[]');
    parentTask.checklist = JSON.parse(parentTask.checklist || '[]');
    parentTask.settings = JSON.parse(parentTask.settings || '{}');
    parentTask.metadata = JSON.parse(parentTask.metadata || '{}');

    // Build where conditions for subtasks
    const where = { parent_id: parentId };
    if (options.status) where.status = options.status;
    if (options.priority) where.priority = options.priority;

    // Get direct child tasks (subtasks)
    const subtasks = userDb.select('tasks', {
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

    // Create subtask using unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Verify parent task exists and user has access
    const parentTask = userDb.selectOne('tasks', { where: { id: parentId } });
    if (!parentTask) {
      return NextResponse.json({ error: 'Parent task not found or access denied' }, { status: 404 });
    }

    // Create new subtask
    const subtaskId = crypto.randomUUID();
    const newSubtask = {
      id: subtaskId,
      parent_id: parentId,
      title: taskData.title,
      description: taskData.description || null,
      is_project: false,
      status: taskData.status || 'pending',
      priority: taskData.priority || 'medium',
      due_date: taskData.dueDate || null,
      estimated_hours: taskData.estimatedHours || null,
      hourly_rate: taskData.hourlyRate || null,
      track_time: taskData.trackTime || false,
      tags: JSON.stringify(taskData.tags || []),
      checklist: JSON.stringify(taskData.checklist || []),
      settings: JSON.stringify(taskData.settings || {}),
      metadata: JSON.stringify(taskData.metadata || {}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (!newSubtask.title?.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Insert subtask
    userDb.insert('tasks', newSubtask);

    // Get created subtask with hydrated fields
    const subtask = {
      ...newSubtask,
      tags: JSON.parse(newSubtask.tags),
      checklist: JSON.parse(newSubtask.checklist),
      settings: JSON.parse(newSubtask.settings),
      metadata: JSON.parse(newSubtask.metadata)
    };

    // Hydrate parent task for response
    parentTask.tags = JSON.parse(parentTask.tags || '[]');
    parentTask.checklist = JSON.parse(parentTask.checklist || '[]');
    parentTask.settings = JSON.parse(parentTask.settings || '{}');
    parentTask.metadata = JSON.parse(parentTask.metadata || '{}');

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