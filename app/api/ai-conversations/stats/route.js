import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { aiConversationService } from '@/lib/services/ai-conversations';

/**
 * @tool getAIConversationStats
 * @description Get AI conversation statistics and analytics
 * @returns {Object} { stats: Object }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stats = await aiConversationService.getConversationStats(session.user.id);

    return NextResponse.json({ stats });
  } catch (error) {
    console.error('AI Conversation stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}