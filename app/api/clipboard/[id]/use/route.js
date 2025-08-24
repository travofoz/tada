import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardDb } from '@/lib/database/db';

/**
 * POST /api/clipboard/[id]/use
 * Record usage of clipboard item (increments counter and updates last used)
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const existingItem = clipboardDb.getById(id, session.user.id);
    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    clipboardDb.recordUsage(id, session.user.id);

    const updatedItem = clipboardDb.getById(id, session.user.id);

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