import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { aiConversationService } from '@/lib/services/ai-conversations';

/**
 * @tool getAIConversation
 * @description Get a specific AI conversation by ID with full conversation history
 * @param {string} id - Conversation ID
 * @returns {Object} { conversation: Object }
 */
export async function GET(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const conversation = await aiConversationService.getConversation(session.user.id, id);

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error('AI Conversation GET error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateAIConversation
 * @description Update AI conversation (append messages, change name, etc.)
 * @param {string} id - Conversation ID
 * @param {string} [name] - Conversation name
 * @param {Array} [conversation_history] - Updated conversation history
 * @param {number} [tool_count] - Updated tool count
 * @param {Object} [token_usage] - Updated token usage statistics
 * @param {string} [status] - Conversation status (active, archived, completed)
 * @returns {Object} { conversation: Object, message: string }
 */
export async function PUT(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const body = await request.json();

    const conversation = await aiConversationService.updateConversation(session.user.id, id, body);

    return NextResponse.json({ 
      conversation,
      message: 'AI conversation updated successfully'
    });

  } catch (error) {
    console.error('AI Conversation PUT error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteAIConversation
 * @description Delete AI conversation permanently
 * @param {string} id - Conversation ID
 * @returns {Object} { message: string }
 */
export async function DELETE(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const result = await aiConversationService.deleteConversation(session.user.id, id);
    
    if (!result.deleted) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'AI conversation deleted successfully'
    });

  } catch (error) {
    console.error('AI Conversation DELETE error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}