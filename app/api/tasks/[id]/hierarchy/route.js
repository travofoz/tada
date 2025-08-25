import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

/**
 * @tool getTaskHierarchy
 * @description Get complete task hierarchy (task with all descendants)
 * @param {string} taskId - Task ID (from URL path)
 * @param {string} [teamId] - Team ID for team tasks
 * @param {string} [orgId] - Organization ID for org tasks
 * @param {number} [maxDepth] - Maximum depth of hierarchy to return
 * @returns {Object} { hierarchy: Object, totalDescendants: number }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: taskId } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'),
      maxDepth: searchParams.get('maxDepth') ? parseInt(searchParams.get('maxDepth')) : null
    };

    // Get task hierarchy from unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    const buildHierarchy = (taskId, currentDepth = 0) => {
      if (options.maxDepth && currentDepth >= options.maxDepth) {
        return null;
      }
      
      const task = userDb.selectOne('tasks', { where: { id: taskId } });
      if (!task) return null;
      
      // Hydrate JSON fields
      task.tags = JSON.parse(task.tags || '[]');
      task.checklist = JSON.parse(task.checklist || '[]');
      task.settings = JSON.parse(task.settings || '{}');
      task.metadata = JSON.parse(task.metadata || '{}');
      
      // Get direct children
      const children = userDb.select('tasks', {
        where: { parent_id: taskId },
        orderBy: { created_at: 'ASC' }
      }).map(child => buildHierarchy(child.id, currentDepth + 1)).filter(Boolean);
      
      return {
        ...task,
        children
      };
    };
    
    const hierarchy = buildHierarchy(taskId);
    
    if (!hierarchy) {
      return NextResponse.json({ error: 'Task not found or access denied' }, { status: 404 });
    }

    // Count total descendants
    const countDescendants = (task) => {
      let count = task.children ? task.children.length : 0;
      if (task.children) {
        task.children.forEach(child => {
          count += countDescendants(child);
        });
      }
      return count;
    };

    const totalDescendants = countDescendants(hierarchy);

    return NextResponse.json({
      hierarchy,
      totalDescendants
    });

  } catch (error) {
    console.error('Task hierarchy GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}