import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * GET /api/tasks/[id]
 * Get a specific task
 */
export async function GET(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    const task = database.selectOne(
      'SELECT * FROM todos WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Parse JSON fields
    task.tags = task.tags ? JSON.parse(task.tags) : [];

    return NextResponse.json({ task });
  } catch (error) {
    console.error('Task GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PUT /api/tasks/[id]
 * Update a task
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

    // Check if task exists and user has access (either owns task or owns project)
    const existingTask = database.selectOne(
      `SELECT t.*, p.owner_user_id as project_owner 
       FROM todos t 
       LEFT JOIN projects p ON t.project_id = p.id 
       WHERE t.id = @id AND (t.user_id = @userId OR p.owner_user_id = @userId)`,
      { id, userId: session.user.id }
    );

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const {
      title,
      description,
      status,
      priority,
      dueDate,
      estimatedHours,
      hourlyRate,
      trackTime,
      tags
    } = body;

    // Build update query dynamically
    const updates = [];
    const queryParams = { id, userId: session.user.id };

    if (title !== undefined) {
      updates.push('title = @title');
      queryParams.title = title.trim();
    }
    if (description !== undefined) {
      updates.push('description = @description');
      queryParams.description = description;
    }
    if (status !== undefined) {
      updates.push('status = @status');
      queryParams.status = status;
      
      // Set completed_at if marking as completed
      if (status === 'completed' && existingTask.status !== 'completed') {
        updates.push('completed_at = @completedAt');
        queryParams.completedAt = new Date().toISOString();
      } else if (status !== 'completed') {
        updates.push('completed_at = NULL');
      }
    }
    if (priority !== undefined) {
      updates.push('priority = @priority');
      queryParams.priority = priority;
    }
    if (dueDate !== undefined) {
      updates.push('due_date = @dueDate');
      queryParams.dueDate = dueDate ? new Date(dueDate).toISOString() : null;
    }
    if (estimatedHours !== undefined) {
      updates.push('estimated_hours = @estimatedHours');
      queryParams.estimatedHours = estimatedHours;
    }
    if (hourlyRate !== undefined) {
      updates.push('hourly_rate = @hourlyRate');
      queryParams.hourlyRate = hourlyRate;
    }
    if (trackTime !== undefined) {
      updates.push('track_time = @trackTime');
      queryParams.trackTime = trackTime;
    }
    if (tags !== undefined) {
      updates.push('tags = @tags');
      queryParams.tags = JSON.stringify(tags);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');

    const query = `UPDATE todos SET ${updates.join(', ')} WHERE id = @id AND user_id = @userId`;
    
    database.update(query, params);

    // Get updated task
    const updatedTask = database.selectOne(
      'SELECT * FROM todos WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    // Parse JSON fields
    updatedTask.tags = updatedTask.tags ? JSON.parse(updatedTask.tags) : [];

    return NextResponse.json({ 
      task: updatedTask,
      message: 'Task updated successfully'
    });

  } catch (error) {
    console.error('Task PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/tasks/[id]
 * Delete a task
 */
export async function DELETE(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    // Check if task exists and belongs to user
    const task = database.selectOne(
      'SELECT * FROM todos WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Delete task (cascading will handle dependencies, files, etc.)
    database.delete(
      'DELETE FROM todos WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    return NextResponse.json({ 
      message: 'Task deleted successfully'
    });

  } catch (error) {
    console.error('Task DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}