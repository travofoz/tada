import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { notificationsService } from '@/lib/services/notifications';
import { broadcast } from '@/lib/websocket/server';

/**
 * @tool getUserNotifications
 * @description Get notifications for authenticated user
 * @param {boolean} [unread] - Filter to unread notifications only
 * @param {string} [type] - Filter by notification type
 * @param {number} [limit] - Max results to return (default: 50)
 * @param {string} [orgId] - Organization ID for org notifications
 * @returns {Object} { notifications: Array, unreadCount: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit')) || 50;
    const orgId = searchParams.get('orgId');

    const options = {
      isRead: unreadOnly ? false : undefined,
      type,
      limit
    };

    const notifications = await notificationsService.getUserNotifications(session.user.id, options);
    const unreadCounts = await notificationsService.getUnreadCounts(session.user.id, { orgId });

    return NextResponse.json({ 
      notifications,
      unreadCount: unreadCounts.user + (unreadCounts.org || 0)
    });
    
  } catch (error) {
    console.error('Notifications GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createUserNotification
 * @description Create notification for user (internal API)
 * @param {string} userId - Target user ID (required)
 * @param {string} title - Notification title (required)
 * @param {string} content - Notification content (required)
 * @param {string} [notification_type] - Notification type (info, warning, error, success)
 * @param {string} [sender_user_id] - Sender user ID
 * @param {string} [resource_type] - Related resource type
 * @param {string} [resource_id] - Related resource ID
 * @param {string} [action_url] - Action URL for notification
 * @param {string} [orgId] - Organization ID for org notifications
 * @returns {Object} { notification: Object }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      userId,
      orgId,
      title,
      content,
      notification_type,
      sender_user_id,
      resource_type,
      resource_id,
      action_url
    } = body;

    if (!userId || !title || !content) {
      return NextResponse.json({ error: 'userId, title, and content are required' }, { status: 400 });
    }

    const notificationData = {
      title,
      content,
      notification_type,
      sender_user_id,
      resource_type,
      resource_id,
      action_url
    };

    const notification = await notificationsService.createUserNotification(userId, notificationData);

    // Broadcast to user via WebSocket
    if (broadcast?.notification) {
      broadcast.notification(userId, notification);
    }

    return NextResponse.json({ notification }, { status: 201 });
    
  } catch (error) {
    console.error('Notification creation error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}