import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { notificationsService } from '@/lib/services/notifications';

/**
 * PUT /api/notifications/[id]
 * Mark notification as read/unread
 */
/**
 * @tool markNotificationRead
 * @description Mark user notification as read
 * @param {string} id - Notification ID
 * @param {boolean} [read] - Whether to mark as read (default: true)
 * @returns {Object} { success: boolean, read: boolean }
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

    if (read) {
      const result = await notificationsService.markUserNotificationRead(session.user.id, id);
      
      if (!result.marked) {
        return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
      }
    }

    return NextResponse.json({ 
      success: true,
      read 
    });
  } catch (error) {
    console.error('Notification update error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/notifications/[id]
 * Delete notification
 */
/**
 * @tool deleteNotification
 * @description Delete user notification
 * @param {string} id - Notification ID
 * @returns {Object} { success: boolean }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    const result = await notificationsService.deleteUserNotification(session.user.id, id);
    
    if (!result.deleted) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notification delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}