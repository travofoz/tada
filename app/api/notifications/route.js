import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';
import { broadcast } from '@/lib/websocket/server';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/notifications
 * Get notifications for user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';
    const limit = parseInt(searchParams.get('limit')) || 50;

    let query = `
      SELECT n.*, a.action_type, a.resource_type, a.metadata,
             u.name as actor_name
      FROM notifications n
      LEFT JOIN activities a ON n.activity_id = a.id
      LEFT JOIN users u ON a.actor_user_id = u.id
      WHERE n.user_id = @userId
    `;

    if (unreadOnly) {
      query += ' AND n.read_at IS NULL';
    }

    query += ' ORDER BY n.created_at DESC LIMIT @limit';

    const notifications = database.select(query, { 
      userId: session.user.id, 
      limit 
    });

    // Parse JSON metadata
    notifications.forEach(notification => {
      if (notification.metadata) {
        try {
          notification.metadata = JSON.parse(notification.metadata);
        } catch {
          notification.metadata = {};
        }
      }
    });

    // Get unread count
    const unreadCount = database.selectOne(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = @userId AND read_at IS NULL',
      { userId: session.user.id }
    ).count;

    return NextResponse.json({ 
      notifications,
      unreadCount
    });
  } catch (error) {
    console.error('Notifications GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/notifications
 * Create notification (internal API)
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      userId,
      type,
      title,
      message,
      actionUrl,
      activityId
    } = body;

    if (!userId || !type || !title) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const notificationId = uuidv7();

    // Create notification
    database.insert(
      `INSERT INTO notifications (id, user_id, activity_id, type, title, message, action_url)
       VALUES (@id, @userId, @activityId, @type, @title, @message, @actionUrl)`,
      {
        id: notificationId,
        userId,
        activityId: activityId || null,
        type,
        title,
        message: message || null,
        actionUrl: actionUrl || null
      }
    );

    // Get created notification
    const notification = database.selectOne(
      'SELECT * FROM notifications WHERE id = @id',
      { id: notificationId }
    );

    // Broadcast to user via WebSocket
    broadcast.notification(userId, notification);

    return NextResponse.json({ notification }, { status: 201 });
  } catch (error) {
    console.error('Notification creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}