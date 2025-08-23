import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, color, position } = body;

    // Verify ownership
    const list = database.selectOne(
      'SELECT * FROM lists WHERE id = ? AND (owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?))',
      [id, session.user.id, session.user.id]
    );

    if (!list) {
      return NextResponse.json({ error: 'List not found' }, { status: 404 });
    }

    // Update list
    database.update(
      'UPDATE lists SET name = ?, description = ?, color = ?, position = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name || list.name, description ?? list.description, color || list.color, position ?? list.position, id]
    );

    const updatedList = database.selectOne('SELECT * FROM lists WHERE id = ?', [id]);
    return NextResponse.json({ list: updatedList });
  } catch (error) {
    console.error('List PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Verify ownership
    const list = database.selectOne(
      'SELECT * FROM lists WHERE id = ? AND (owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?))',
      [id, session.user.id, session.user.id]
    );

    if (!list) {
      return NextResponse.json({ error: 'List not found' }, { status: 404 });
    }

    // Delete all tasks in the list first
    database.delete('DELETE FROM todos WHERE list_id = ?', [id]);
    
    // Delete the list
    database.delete('DELETE FROM lists WHERE id = ?', [id]);

    return NextResponse.json({ message: 'List deleted successfully' });
  } catch (error) {
    console.error('List DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}