import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * @tool getTaskDependencies
 * @description Get task dependencies and blocking relationships
 * @param {string} taskId - Task ID (from URL path)
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { dependencies: Array, blockedBy: Array, canStart: boolean }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: taskId } = await params;
    
    // Check if user has access to this task
    const task = database.selectOne(
      `SELECT t.*, p.owner_user_id as project_owner 
       FROM todos t 
       LEFT JOIN projects p ON t.project_id = p.id 
       WHERE t.id = ? AND (t.user_id = ? OR p.owner_user_id = ?)`,
      [taskId, session.user.id, session.user.id]
    );

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Get tasks that this task blocks (dependencies)
    const dependencies = database.select(
      `SELECT td.id as dependencyId, t.id, t.title, t.status, t.priority, t.estimated_hours
       FROM task_dependencies td
       JOIN todos t ON td.blocked_task_id = t.id
       WHERE td.blocking_task_id = ?
       ORDER BY t.priority DESC, t.created_at`,
      [taskId]
    );

    // Get tasks that block this task (blocked by)
    const blockedBy = database.select(
      `SELECT td.id as dependencyId, t.id, t.title, t.status, t.priority, t.estimated_hours
       FROM task_dependencies td
       JOIN todos t ON td.blocking_task_id = t.id
       WHERE td.blocked_task_id = ?
       ORDER BY t.priority DESC, t.created_at`,
      [taskId]
    );

    return NextResponse.json({
      dependencies,
      blockedBy,
      canStart: blockedBy.every(dep => dep.status === 'completed')
    });

  } catch (error) {
    console.error('Task dependencies GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createTaskDependency
 * @description Add a new task dependency (blocking relationship)
 * @param {string} taskId - Blocking task ID (from URL path)
 * @param {string} dependsOnTaskId - Task ID that will be blocked
 * @param {string} [type] - Dependency type (default: 'blocks')
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { id: string, message: string }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: blockingTaskId } = await params;
    const { dependsOnTaskId: blockedTaskId, type = 'blocks' } = await request.json();

    // Validate both tasks exist and user has access
    const blockingTask = database.selectOne(
      `SELECT t.*, p.owner_user_id as project_owner 
       FROM todos t 
       LEFT JOIN projects p ON t.project_id = p.id 
       WHERE t.id = ? AND (t.user_id = ? OR p.owner_user_id = ?)`,
      [blockingTaskId, session.user.id, session.user.id]
    );

    const blockedTask = database.selectOne(
      `SELECT t.*, p.owner_user_id as project_owner 
       FROM todos t 
       LEFT JOIN projects p ON t.project_id = p.id 
       WHERE t.id = ? AND (t.user_id = ? OR p.owner_user_id = ?)`,
      [blockedTaskId, session.user.id, session.user.id]
    );

    if (!blockingTask || !blockedTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Prevent self-dependency
    if (blockingTaskId === blockedTaskId) {
      return NextResponse.json({ error: 'Task cannot depend on itself' }, { status: 400 });
    }

    // Check for circular dependencies
    const hasCircularDep = checkCircularDependency(blockingTaskId, blockedTaskId);
    if (hasCircularDep) {
      return NextResponse.json({ error: 'This would create a circular dependency' }, { status: 400 });
    }

    // Check if dependency already exists
    const existingDep = database.selectOne(
      'SELECT id FROM task_dependencies WHERE blocking_task_id = ? AND blocked_task_id = ?',
      [blockingTaskId, blockedTaskId]
    );

    if (existingDep) {
      return NextResponse.json({ error: 'Dependency already exists' }, { status: 400 });
    }

    // Create the dependency
    const dependencyId = crypto.randomUUID();
    database.insert(
      'INSERT INTO task_dependencies (id, blocking_task_id, blocked_task_id, created_at, created_by) VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?)',
      [dependencyId, blockingTaskId, blockedTaskId, session.user.id]
    );

    // Update blocked task status if it's currently in progress but now blocked
    const stillBlocked = database.selectOne(
      `SELECT COUNT(*) as count FROM task_dependencies td
       JOIN todos t ON td.blocking_task_id = t.id
       WHERE td.blocked_task_id = ? AND t.status != 'completed'`,
      [blockedTaskId]
    );

    if (stillBlocked.count > 0 && blockedTask.status === 'in_progress') {
      database.update(
        'UPDATE todos SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['blocked', blockedTaskId]
      );
    }

    return NextResponse.json({ 
      id: dependencyId,
      message: 'Dependency created successfully' 
    });

  } catch (error) {
    console.error('Task dependencies POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * Check for circular dependencies using DFS
 */
function checkCircularDependency(startTaskId, targetTaskId, visited = new Set()) {
  if (visited.has(startTaskId)) {
    return startTaskId === targetTaskId;
  }

  visited.add(startTaskId);

  // Get all tasks that the current task depends on (blocks)
  const dependencies = database.select(
    'SELECT blocked_task_id FROM task_dependencies WHERE blocking_task_id = ?',
    [startTaskId]
  );

  for (const dep of dependencies) {
    if (dep.blocked_task_id === targetTaskId) {
      return true;
    }
    
    if (checkCircularDependency(dep.blocked_task_id, targetTaskId, visited)) {
      return true;
    }
  }

  visited.delete(startTaskId);
  return false;
}