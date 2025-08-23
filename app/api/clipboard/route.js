import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/clipboard
 * Get all clipboard items for user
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

    let items;

    if (query) {
      items = clipboardDb.search(session.user.id, query, limit);
    } else if (type) {
      items = clipboardDb.getByType(session.user.id, type);
    } else if (favorites === 'true') {
      items = clipboardDb.getFavorites(session.user.id);
    } else {
      items = clipboardDb.getUserItems(session.user.id, limit);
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
 * POST /api/clipboard
 * Create new clipboard item
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, contentType = 'text', tags = [] } = body;

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const id = uuidv7();

    // Auto-detect content type if not specified
    let finalContentType = contentType;
    if (contentType === 'text' && content.includes('://')) {
      finalContentType = 'url';
    }

    // Auto-generate title if not provided
    let finalTitle = title;
    if (!title && finalContentType === 'url') {
      try {
        const url = new URL(content);
        finalTitle = url.hostname;
      } catch {
        finalTitle = content.substring(0, 50) + (content.length > 50 ? '...' : '');
      }
    } else if (!title) {
      finalTitle = content.substring(0, 50) + (content.length > 50 ? '...' : '');
    }

    clipboardDb.create({
      id,
      userId: session.user.id,
      title: finalTitle,
      content: content.trim(),
      contentType: finalContentType,
      tags
    });

    const item = clipboardDb.getById(id, session.user.id);
    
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