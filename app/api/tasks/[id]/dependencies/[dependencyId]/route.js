import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * @tool removeTaskDependency
 * @description Remove a task dependency (unblock a task)
 * @param {string} taskId - Task ID (from URL path)
 * @param {string} dependencyId - Dependency ID to remove (from URL path)
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { message: string }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: taskId, dependencyId } = await params;
    
    // Check if user has access to modify this dependency
    const dependency = database.selectOne(
      `SELECT td.*, t1.project_id as blocking_project_id, t2.project_id as blocked_project_id,
              p1.owner_user_id as blocking_project_owner, p2.owner_user_id as blocked_project_owner
       FROM task_dependencies td
       JOIN todos t1 ON td.blocking_task_id = t1.id
       JOIN todos t2 ON td.blocked_task_id = t2.id
       JOIN projects p1 ON t1.project_id = p1.id
       JOIN projects p2 ON t2.project_id = p2.id
       WHERE td.id = ? AND (td.blocking_task_id = ? OR td.blocked_task_id = ?)`,
      [dependencyId, taskId, taskId]
    );

    if (!dependency) {
      return NextResponse.json({ error: 'Dependency not found' }, { status: 404 });
    }

    // Check if user has permission to remove this dependency
    const hasPermission = 
      dependency.blocking_project_owner === session.user.id ||
      dependency.blocked_project_owner === session.user.id ||
      dependency.created_by === session.user.id;

    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Remove the dependency
    database.delete('DELETE FROM task_dependencies WHERE id = ?', [dependencyId]);

    // Check if the previously blocked task can now be unblocked
    const blockedTaskId = dependency.blocked_task_id;
    const remainingBlockers = database.selectOne(
      `SELECT COUNT(*) as count FROM task_dependencies td
       JOIN todos t ON td.blocking_task_id = t.id
       WHERE td.blocked_task_id = ? AND t.status != 'completed'`,
      [blockedTaskId]
    );

    // If no more blockers and task is currently blocked, change status to pending
    if (remainingBlockers.count === 0) {
      const blockedTask = database.selectOne('SELECT status FROM todos WHERE id = ?', [blockedTaskId]);
      if (blockedTask && blockedTask.status === 'blocked') {
        database.update(
          'UPDATE todos SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          ['pending', blockedTaskId]
        );
      }
    }

    return NextResponse.json({ 
      message: 'Dependency removed successfully' 
    });

  } catch (error) {
    console.error('Task dependency DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}