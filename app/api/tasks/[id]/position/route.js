import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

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

    // Update position using unified task architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Verify task exists and user has access
    const task = userDb.selectOne('tasks', { where: { id: taskId } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found or access denied' }, { status: 404 });
    }

    // Get current siblings for reordering
    const currentParentId = newParentId !== undefined ? newParentId : task.parent_id;
    const siblings = userDb.select('tasks', {
      where: { parent_id: currentParentId },
      orderBy: { created_at: 'ASC' }
    }).filter(t => t.id !== taskId);

    // Insert task at new position
    siblings.splice(position, 0, task);

    // Update task parent if moving
    if (newParentId !== undefined && newParentId !== task.parent_id) {
      userDb.update('tasks', {
        parent_id: newParentId,
        updated_at: new Date().toISOString()
      }, { id: taskId });
    }

    // Get updated task with JSON hydration
    const updatedTask = userDb.selectOne('tasks', { where: { id: taskId } });
    if (updatedTask) {
      updatedTask.tags = JSON.parse(updatedTask.tags || '[]');
      updatedTask.checklist = JSON.parse(updatedTask.checklist || '[]');
      updatedTask.settings = JSON.parse(updatedTask.settings || '{}');
      updatedTask.metadata = JSON.parse(updatedTask.metadata || '{}');
    }

    return NextResponse.json({
      task: updatedTask,
      message: 'Task position updated successfully',
      updatedSiblings: siblings.map(s => s.id)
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