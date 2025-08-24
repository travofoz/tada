import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardService } from '@/lib/services/clipboard';

/**
 * @tool useClipboardItem
 * @description Record usage of clipboard item (increments counter and updates last used)
 * @param {string} id - Clipboard item ID
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { item: Object }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');

    const updatedItem = await clipboardService.incrementUseCount(session.user.id, id, { teamId, orgId });

    return NextResponse.json({
      item: {
        ...updatedItem,
        tags: JSON.parse(updatedItem.tags || '[]'),
        is_favorite: Boolean(updatedItem.is_favorite)
      }
    });

  } catch (error) {
    console.error('Clipboard usage POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}