import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { chatService } from '@/lib/services/chat';

/**
 * @tool getChatMessages
 * @description Get messages for a chat channel
 * @param {string} channelId - Channel ID (from URL path)
 * @param {string} [teamId] - Team ID for team channels
 * @param {string} [orgId] - Organization ID for org channels  
 * @param {number} [limit] - Message limit (default 50)
 * @param {number} [offset] - Message offset for pagination
 * @returns {Array} Chat messages
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: channelId } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'),
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')) : 0
    };

    const messages = await chatService.getMessages(session.user.id, channelId, options);

    return NextResponse.json({ 
      messages: messages.reverse(), // Return in chronological order
      total: messages.length 
    });

  } catch (error) {
    console.error('Chat messages GET error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool sendChatMessage
 * @description Send a message to a chat channel
 * @param {string} channelId - Channel ID (from URL path)
 * @param {string} content - Message content (required)
 * @param {string} [replyToMessageId] - ID of message being replied to
 * @param {string} [teamId] - Team ID for team channels
 * @param {string} [orgId] - Organization ID for org channels
 * @returns {Object} Sent message
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: channelId } = params;
    const body = await request.json();
    const { teamId, orgId, ...messageData } = body;
    const options = { teamId, orgId };

    const message = await chatService.sendMessage(session.user.id, channelId, messageData, options);

    return NextResponse.json({
      message: 'Message sent successfully',
      chatMessage: message
    }, { status: 201 });

  } catch (error) {
    console.error('Chat message POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}