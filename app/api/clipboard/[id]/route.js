import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { clipboardDb } from '@/lib/database/db';

/**
 * GET /api/clipboard/[id]
 * Get single clipboard item
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const item = clipboardDb.getById(id, session.user.id);

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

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
 * PATCH /api/clipboard/[id]
 * Update clipboard item
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, content, contentType, tags, isFavorite } = body;

    const existingItem = clipboardDb.getById(id, session.user.id);
    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    clipboardDb.update(id, session.user.id, {
      title,
      content,
      contentType,
      tags,
      isFavorite
    });

    const updatedItem = clipboardDb.getById(id, session.user.id);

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
 * DELETE /api/clipboard/[id]
 * Delete clipboard item
 */
export async function DELETE(request, { params }) {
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

    clipboardDb.delete(id, session.user.id);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Clipboard item DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

