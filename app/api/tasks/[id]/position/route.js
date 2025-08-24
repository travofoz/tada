import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { taskService } from '@/lib/services/tasks';

/**
 * @tool updateTaskPosition
 * @description Update task position in hierarchy (reorder tasks)
 * @param {string} taskId - Task ID (from URL path)
 * @param {number} position - New position (0-based index)
 * @param {string} [newParentId] - New parent task ID (for moving to different parent)
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @returns {Object} { task: Object, message: string, updatedSiblings: Array }
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: taskId } = params;
    const { position, newParentId, teamId, orgId } = await request.json();

    if (typeof position !== 'number' || position < 0) {
      return NextResponse.json({ error: 'Position must be a non-negative number' }, { status: 400 });
    }

    const options = { teamId, orgId };

    // Verify task exists and user has access
    const task = await taskService.getTask(session.user.id, taskId, options);
    if (!task) {
      return NextResponse.json({ error: 'Task not found or access denied' }, { status: 404 });
    }

    // Update position and optionally move to new parent
    const result = await taskService.updateTaskPosition(session.user.id, taskId, {
      position,
      newParentId,
      ...options
    });

    return NextResponse.json({
      task: result.task,
      message: 'Task position updated successfully',
      updatedSiblings: result.updatedSiblings || []
    });

  } catch (error) {
    console.error('Task position PATCH error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    if (error.message.includes('circular dependency') || error.message.includes('cannot move')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}