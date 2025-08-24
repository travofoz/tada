import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { aiConversationService } from '@/lib/services/ai-conversations';

/**
 * @tool getAIConversations
 * @description Get list of AI assistant conversations
 * @param {string} [status] - Filter by status (active, archived, completed)
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, name)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Max results to return
 * @returns {Object} { conversations: Array }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      status: searchParams.get('status'),
      orderBy: searchParams.get('orderBy') || 'updated_at',
      direction: searchParams.get('direction') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null
    };

    const conversations = await aiConversationService.getConversations(session.user.id, options);

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error('AI Conversations GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createAIConversation
 * @description Create or save new AI assistant conversation
 * @param {string} [name] - Conversation name
 * @param {Array} conversation_history - Array of conversation messages
 * @param {number} [tool_count] - Number of tools available
 * @param {Object} [token_usage] - Token usage statistics
 * @returns {Object} { conversation: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, conversation_history, tool_count, token_usage } = body;

    if (!conversation_history || !Array.isArray(conversation_history)) {
      return NextResponse.json({ 
        error: 'conversation_history is required and must be an array' 
      }, { status: 400 });
    }

    const conversation = await aiConversationService.createConversation(session.user.id, {
      name,
      conversation_history,
      tool_count,
      token_usage
    });

    return NextResponse.json({ 
      conversation,
      message: 'AI conversation saved successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('AI Conversations POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}