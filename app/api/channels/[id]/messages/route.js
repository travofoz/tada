import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { chatDb, database } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import { broadcast } from '@/lib/websocket/server';

/**
 * GET /api/channels/[id]/messages
 * Get messages for channel
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: channelId } = params;
    const { searchParams } = new URL(request.url);
    const before = searchParams.get('before');
    const limit = parseInt(searchParams.get('limit')) || 50;

    // Check if user has access to channel
    const channel = database.selectOne(
      `SELECT c.*, tm.role as user_role
       FROM channels c
       JOIN teams t ON c.team_id = t.id
       JOIN team_memberships tm ON t.id = tm.team_id
       WHERE c.id = @channelId AND tm.user_id = @userId AND tm.status = 'active'`,
      { channelId, userId: session.user.id }
    );

    if (!channel) {
      return NextResponse.json({ error: 'Channel not found or access denied' }, { status: 404 });
    }

    const messages = chatDb.getChannelMessages(channelId, limit, before);

    // Get reactions for each message
    const messagesWithReactions = messages.map(message => ({
      ...message,
      reactions: chatDb.getMessageReactions(message.id)
    }));

    return NextResponse.json({ 
      messages: messagesWithReactions,
      channel: {
        id: channel.id,
        name: channel.name,
        type: channel.type
      }
    });
  } catch (error) {
    console.error('Messages GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/channels/[id]/messages
 * Send message to channel
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: channelId } = params;
    const body = await request.json();
    const { content, messageType = 'text', parentId = null, metadata = {} } = body;

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
    }

    // Check if user has access to channel
    const channel = database.selectOne(
      `SELECT c.*, tm.role as user_role
       FROM channels c
       JOIN teams t ON c.team_id = t.id
       JOIN team_memberships tm ON t.id = tm.team_id
       WHERE c.id = @channelId AND tm.user_id = @userId AND tm.status = 'active'`,
      { channelId, userId: session.user.id }
    );

    if (!channel) {
      return NextResponse.json({ error: 'Channel not found or access denied' }, { status: 404 });
    }

    const messageId = uuidv7();

    // Send message
    chatDb.sendMessage({
      id: messageId,
      channelId,
      userId: session.user.id,
      content: content.trim(),
      messageType,
      parentId,
      metadata
    });

    // Get created message with user info
    const message = database.selectOne(
      `SELECT m.*, u.name as user_name, u.email as user_email
       FROM messages m
       JOIN users u ON m.user_id = u.id
       WHERE m.id = @messageId`,
      { messageId }
    );

    // Parse metadata
    message.metadata = JSON.parse(message.metadata || '{}');

    // Broadcast to channel subscribers via WebSocket
    broadcast.messagePosted?.(channelId, message);

    return NextResponse.json({
      message,
      success: true
    }, { status: 201 });

  } catch (error) {
    console.error('Message send error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}