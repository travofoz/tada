import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardService } from '@/lib/services/clipboard';

/**
 * @tool getClipboardItems
 * @description Get all clipboard items for user with filtering options
 * @param {string} [q] - Search query to filter items
 * @param {string} [type] - Filter by content type (text, url, code, etc)
 * @param {string} [favorites] - Set to 'true' to get only favorite items
 * @param {number} [limit] - Max results to return (default: 50)
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { items: Array }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const type = searchParams.get('type');
    const favorites = searchParams.get('favorites');
    const limit = parseInt(searchParams.get('limit')) || 50;
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    
    const options = { limit, teamId, orgId };
    let items;

    if (query) {
      items = await clipboardService.searchItems(session.user.id, query, options);
    } else if (type) {
      items = await clipboardService.getItemsByType(session.user.id, type, options);
    } else if (favorites === 'true') {
      items = await clipboardService.getFavorites(session.user.id, options);
    } else {
      items = await clipboardService.getUserItems(session.user.id, options);
    }

    // Parse JSON fields
    const processedItems = items.map(item => ({
      ...item,
      tags: JSON.parse(item.tags || '[]'),
      is_favorite: Boolean(item.is_favorite)
    }));

    return NextResponse.json({ items: processedItems });

  } catch (error) {
    console.error('Clipboard GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createClipboardItem
 * @description Create new clipboard item
 * @param {string} title - Title for the clipboard item (auto-generated if not provided)
 * @param {string} content - Content to store (required)
 * @param {string} [contentType] - Content type (text, url, code) - auto-detected if not provided
 * @param {string[]} [tags] - Array of tags for organization
 * @param {string} [teamId] - Team ID for team clipboard
 * @param {string} [orgId] - Organization ID for org clipboard
 * @returns {Object} { item: Object }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, contentType = 'text', tags = [], teamId, orgId } = body;

    const item = await clipboardService.createItem(session.user.id, {
      title,
      content,
      contentType,
      tags
    }, { teamId, orgId });
    
    return NextResponse.json({
      item: {
        ...item,
        tags: JSON.parse(item.tags || '[]'),
        is_favorite: Boolean(item.is_favorite)
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Clipboard POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}