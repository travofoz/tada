import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { chatService } from '@/lib/services/chat';

/**
 * @tool updateChatMessage
 * @description Update a chat message (edit content)
 * @param {string} messageId - Message ID (from URL path)
 * @param {string} content - Updated message content (required)
 * @param {string} [teamId] - Team ID for team messages
 * @param {string} [orgId] - Organization ID for org messages
 * @returns {Object} Updated message
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;
    const body = await request.json();
    const { teamId, orgId, ...updates } = body;
    const options = { teamId, orgId };

    const result = await chatService.updateMessage(session.user.id, messageId, updates, options);

    return NextResponse.json({
      message: 'Chat message updated successfully',
      result
    });

  } catch (error) {
    console.error('Chat message PATCH error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('not found') || error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteChatMessage
 * @description Delete a chat message
 * @param {string} messageId - Message ID (from URL path)
 * @param {string} [teamId] - Team ID for team messages  
 * @param {string} [orgId] - Organization ID for org messages
 * @returns {Object} Delete result
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const result = await chatService.deleteMessage(session.user.id, messageId, options);

    return NextResponse.json({
      message: 'Chat message deleted successfully',
      result
    });

  } catch (error) {
    console.error('Chat message DELETE error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('not found') || error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Message not found or access denied' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}