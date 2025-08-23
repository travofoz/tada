import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * PUT /api/notifications/[id]
 * Mark notification as read/unread
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { read = true } = body;

    // Verify notification belongs to user
    const notification = database.selectOne(
      'SELECT * FROM notifications WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    // Update read status
    database.update(
      'UPDATE notifications SET read_at = @readAt WHERE id = @id',
      { 
        id, 
        readAt: read ? new Date().toISOString() : null 
      }
    );

    return NextResponse.json({ 
      success: true,
      read 
    });
  } catch (error) {
    console.error('Notification update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/notifications/[id]
 * Delete notification
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Verify notification belongs to user
    const notification = database.selectOne(
      'SELECT * FROM notifications WHERE id = @id AND user_id = @userId',
      { id, userId: session.user.id }
    );

    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    // Delete notification
    database.delete(
      'DELETE FROM notifications WHERE id = @id',
      { id }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notification delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}