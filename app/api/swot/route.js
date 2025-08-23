import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { swotDb } from '@/lib/database/db';

/**
 * POST /api/swot
 * Create SWOT analysis entries
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, todoId, teamId, swotData, source = 'manual' } = body;

    if (!swotData) {
      return NextResponse.json({ error: 'SWOT data is required' }, { status: 400 });
    }

    // Use the bulk create function to insert all SWOT entries
    const resourceType = projectId ? 'project' : todoId ? 'todo' : 'team';
    const resourceId = projectId || todoId || teamId;

    const result = swotDb.bulkCreateFromAI(
      session.user.id,
      resourceType,
      resourceId,
      swotData,
      source
    );

    return NextResponse.json({ 
      message: 'SWOT analysis created successfully',
      result 
    }, { status: 201 });

  } catch (error) {
    console.error('SWOT creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * GET /api/swot
 * Get SWOT analysis entries
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const todoId = searchParams.get('todoId');
    const teamId = searchParams.get('teamId');

    let swotEntries = [];

    if (projectId) {
      swotEntries = swotDb.getByProject(projectId);
    } else if (todoId) {
      swotEntries = swotDb.getByTodo(todoId);
    } else if (teamId) {
      swotEntries = swotDb.getByTeam(teamId);
    } else {
      swotEntries = swotDb.getByUserId(session.user.id);
    }

    return NextResponse.json({ swot: swotEntries });

  } catch (error) {
    console.error('SWOT fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}