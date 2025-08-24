import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardService } from '@/lib/services/clipboard';

/**
 * @tool getClipboardItem
 * @description Get single clipboard item by ID
 * @param {string} id - Clipboard item ID
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { item: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');

    const item = await clipboardService.getItem(session.user.id, id, { teamId, orgId });

    return NextResponse.json({
      item: {
        ...item,
        tags: JSON.parse(item.tags || '[]'),
        is_favorite: Boolean(item.is_favorite)
      }
    });

  } catch (error) {
    console.error('Clipboard item GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateClipboardItem
 * @description Update clipboard item
 * @param {string} id - Clipboard item ID
 * @param {string} [title] - Updated title
 * @param {string} [content] - Updated content
 * @param {string} [contentType] - Updated content type
 * @param {string[]} [tags] - Updated tags array
 * @param {boolean} [isFavorite] - Updated favorite status
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { item: Object }
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    
    const body = await request.json();
    const { title, content, contentType, tags, isFavorite } = body;

    const updatedItem = await clipboardService.updateItem(session.user.id, id, {
      title,
      content,
      content_type: contentType,
      tags,
      is_favorite: isFavorite
    }, { teamId, orgId });

    return NextResponse.json({
      item: {
        ...updatedItem,
        tags: JSON.parse(updatedItem.tags || '[]'),
        is_favorite: Boolean(updatedItem.is_favorite)
      }
    });

  } catch (error) {
    console.error('Clipboard item PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteClipboardItem
 * @description Delete clipboard item
 * @param {string} id - Clipboard item ID
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { success: boolean }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');

    const result = await clipboardService.deleteItem(session.user.id, id, { teamId, orgId });

    if (!result.deleted) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Clipboard item DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

