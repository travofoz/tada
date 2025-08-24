import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { aiConversationService } from '@/lib/services/ai-conversations';

/**
 * @tool archiveAIConversation
 * @description Archive AI conversation (soft delete)
 * @param {string} id - Conversation ID
 * @returns {Object} { conversation: Object, message: string }
 */
export async function POST(request, context) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const conversation = await aiConversationService.archiveConversation(session.user.id, id);

    return NextResponse.json({ 
      conversation,
      message: 'AI conversation archived successfully'
    });

  } catch (error) {
    console.error('AI Conversation archive error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}