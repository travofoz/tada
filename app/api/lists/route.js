import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/lists
 * Get lists for the authenticated user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const teamId = searchParams.get('teamId');

    let query = `
      SELECT * FROM lists 
      WHERE owner_user_id = ? OR team_id IN (
        SELECT team_id FROM team_memberships WHERE user_id = ?
      )
    `;
    let params = [session.user.id, session.user.id];

    if (projectId) {
      query += ' AND project_id = ?';
      params.push(projectId);
    }

    if (teamId) {
      query += ' AND team_id = ?';
      params.push(teamId);
    }

    query += ' ORDER BY position, created_at';

    const lists = database.select(query, params);

    return NextResponse.json({ lists });
  } catch (error) {
    console.error('Lists GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/lists
 * Create a new list
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      projectId,
      teamId,
      parentId,
      color = '#6b7280',
      position = 0
    } = body;

    // Validate required fields
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const listId = uuidv7();
    
    // Create list
    database.insert(
      `INSERT INTO lists (id, owner_user_id, team_id, project_id, parent_id, name, description, color, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [listId, session.user.id, teamId || null, projectId || null, parentId || null, name.trim(), description || null, color, position]
    );

    // Get the created list
    const list = database.selectOne('SELECT * FROM lists WHERE id = ?', [listId]);

    return NextResponse.json({ 
      list,
      message: 'List created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Lists POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}