import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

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

    // Get tasks from unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Build where conditions
    const where = {};
    if (options.projectId) where.parent_id = options.projectId; // Tasks under a project
    if (options.status) where.status = options.status;
    if (options.priority) where.priority = options.priority;
    
    // Get tasks (excluding projects unless specifically requested)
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

    // Create task using unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    const newTask = {
      id: crypto.randomUUID(),
      parent_id: taskData.parentId || taskData.projectId || null,
      title: taskData.title,
      description: taskData.description || null,
      status: taskData.status || 'pending',
      priority: taskData.priority || 'medium',
      due_date: taskData.dueDate || null,
      completed_at: null,
      estimated_hours: taskData.estimatedHours || null,
      actual_hours: 0,
      position: 0,
      tags: JSON.stringify(taskData.tags || []),
      is_project: false, // Regular task, not a project
      slug: null, // Only projects have slugs
      color: '#3b82f6', // Default color
      methodology: 'board', // Default methodology
      checklist: JSON.stringify([]),
      settings: JSON.stringify({}),
      metadata: JSON.stringify({}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    userDb.insert('tasks', newTask);
    const task = userDb.selectOne('tasks', { where: { id: newTask.id } });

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