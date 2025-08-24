import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database, chatDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import { broadcast } from '@/lib/websocket/server';

/**
 * @tool addMessageReaction
 * @description Add a reaction to a chat message
 * @param {string} messageId - Message ID (from URL path)
 * @param {string} emoji - Reaction emoji (required)
 * Add reaction to message
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;
    const { emoji } = await request.json();

    if (!emoji) {
      return NextResponse.json({ error: 'Emoji is required' }, { status: 400 });
    }

    // Check if message exists and user has access
    const message = database.selectOne(`
      SELECT m.*, c.team_id 
      FROM messages m
      JOIN channels c ON m.channel_id = c.id
      JOIN team_memberships tm ON c.team_id = tm.team_id
      WHERE m.id = ? AND tm.user_id = ? AND tm.status = 'active'
    `, [messageId, session.user.id]);

    if (!message) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }

    // Check if user already reacted with this emoji
    const existingReaction = database.selectOne(`
      SELECT id FROM message_reactions 
      WHERE message_id = ? AND user_id = ? AND emoji = ?
    `, [messageId, session.user.id, emoji]);

    if (existingReaction) {
      // Remove existing reaction (toggle)
      database.delete(
        'DELETE FROM message_reactions WHERE id = ?',
        [existingReaction.id]
      );
    } else {
      // Add new reaction
      const reactionId = uuidv7();
      database.insert(`
        INSERT INTO message_reactions (id, message_id, user_id, emoji)
        VALUES (?, ?, ?, ?)
      `, [reactionId, messageId, session.user.id, emoji]);
    }

    // Broadcast reaction update
    broadcast.messageReactionAdded?.(message.team_id, {
      messageId,
      userId: session.user.id,
      emoji,
      action: existingReaction ? 'removed' : 'added'
    });

    return NextResponse.json({ 
      success: true,
      action: existingReaction ? 'removed' : 'added'
    });

  } catch (error) {
    console.error('Reaction error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool getMessageReactions
 * @description Get reactions for a chat message
 * @param {string} messageId - Message ID (from URL path)
 * Get reactions for message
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
      SELECT m.*, c.team_id 
      FROM messages m
      JOIN channels c ON m.channel_id = c.id
      JOIN team_memberships tm ON c.team_id = tm.team_id
      WHERE m.id = ? AND tm.user_id = ? AND tm.status = 'active'
    `, [messageId, session.user.id]);

    if (!message) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }

    // Get all reactions with user info
    const reactions = database.select(`
      SELECT mr.*, u.name as user_name
      FROM message_reactions mr
      JOIN users u ON mr.user_id = u.id
      WHERE mr.message_id = ?
      ORDER BY mr.created_at ASC
    `, [messageId]);

    return NextResponse.json({ reactions });

  } catch (error) {
    console.error('Get reactions error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}