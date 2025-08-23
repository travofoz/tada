import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { teamDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/teams
 * Get teams for authenticated user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const teams = teamDb.getForUser(session.user.id);

    return NextResponse.json({ teams });
  } catch (error) {
    console.error('Teams GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/teams
 * Create a new team
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, slug } = body;

    // Validate required fields
    if (!name?.trim() || !slug?.trim()) {
      return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
    }

    // Check if slug is taken
    const existingTeam = teamDb.getBySlug(slug);
    if (existingTeam) {
      return NextResponse.json({ error: 'Slug already taken' }, { status: 409 });
    }

    const teamId = uuidv7();
    
    // Create team
    teamDb.create({
      id: teamId,
      name: name.trim(),
      description: description || null,
      slug: slug.trim().toLowerCase(),
      ownerUserId: session.user.id
    });

    // Add owner as team member
    const membershipId = uuidv7();
    teamDb.addMember({
      id: membershipId,
      teamId,
      userId: session.user.id,
      role: 'owner',
      invitedBy: session.user.id
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'created',
      resourceType: 'team',
      resourceId: teamId,
      teamId,
      metadata: { name }
    });

    // Get created team with membership info
    const teams = teamDb.getForUser(session.user.id);
    const createdTeam = teams.find(t => t.id === teamId);

    return NextResponse.json({
      team: createdTeam,
      message: 'Team created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Teams POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}