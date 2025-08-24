import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database, chatDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import { broadcast } from '@/lib/websocket/server';

/**
 * @tool editMessage
 * @description Edit a chat message
 * @param {string} messageId - Message ID (from URL path)
 * @param {string} content - Updated message content (required)
 * Edit message content
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;
    const { content } = await request.json();

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    // Check if message exists and user is the author
    const message = database.selectOne(`
      SELECT m.*, c.team_id 
      FROM messages m
      JOIN channels c ON m.channel_id = c.id
      WHERE m.id = ? AND m.user_id = ?
    `, [messageId, session.user.id]);

    if (!message) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }

    // Update message
    database.update(`
      UPDATE messages 
      SET content = ?, edited_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [content.trim(), messageId]);

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'edited',
      resourceType: 'message',
      resourceId: messageId,
      teamId: message.team_id,
      metadata: { originalContent: message.content, newContent: content }
    });

    // Get updated message with user info
    const updatedMessage = database.selectOne(`
      SELECT m.*, u.name as user_name, u.email as user_email
      FROM messages m
      JOIN users u ON m.user_id = u.id
      WHERE m.id = ?
    `, [messageId]);

    // Broadcast message update
    broadcast.messageEdited?.(message.team_id, updatedMessage, session.user.id);

    return NextResponse.json({ 
      message: updatedMessage,
      success: true 
    });

  } catch (error) {
    console.error('Message edit error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteMessage
 * @description Delete a chat message
 * @param {string} messageId - Message ID (from URL path)
 * Delete message
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;

    // Check if message exists and user is the author or has admin rights
    const message = database.selectOne(`
      SELECT m.*, c.team_id, tm.role as user_role
      FROM messages m
      JOIN channels c ON m.channel_id = c.id
      JOIN team_memberships tm ON c.team_id = tm.team_id
      WHERE m.id = ? AND tm.user_id = ? AND tm.status = 'active'
      AND (m.user_id = ? OR tm.role IN ('owner', 'admin'))
    `, [messageId, session.user.id, session.user.id]);

    if (!message) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }

    // Store original content for activity log
    const originalContent = message.content;

    // Delete message (cascade will handle reactions)
    database.delete('DELETE FROM messages WHERE id = ?', [messageId]);

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'deleted',
      resourceType: 'message',
      resourceId: messageId,
      teamId: message.team_id,
      metadata: { deletedContent: originalContent, authorId: message.user_id }
    });

    // Broadcast message deletion
    broadcast.messageDeleted?.(message.team_id, messageId, session.user.id);

    return NextResponse.json({ 
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('Message delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool getMessage
 * @description Get a specific chat message by ID
 * @param {string} messageId - Message ID (from URL path)
 * Get single message with reactions
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;

    // Check if message exists and user has access
    const message = database.selectOne(`
      SELECT m.*, u.name as user_name, u.email as user_email, c.team_id
      FROM messages m
      JOIN users u ON m.user_id = u.id
      JOIN channels c ON m.channel_id = c.id
      JOIN team_memberships tm ON c.team_id = tm.team_id
      WHERE m.id = ? AND tm.user_id = ? AND tm.status = 'active'
    `, [messageId, session.user.id]);

    if (!message) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }

    // Get reactions
    const reactions = database.select(`
      SELECT mr.*, u.name as user_name
      FROM message_reactions mr
      JOIN users u ON mr.user_id = u.id
      WHERE mr.message_id = ?
      ORDER BY mr.created_at ASC
    `, [messageId]);

    return NextResponse.json({ 
      ...message,
      reactions 
    });

  } catch (error) {
    console.error('Get message error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}