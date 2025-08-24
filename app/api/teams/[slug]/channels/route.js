import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database, teamDb, chatDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import { broadcast } from '@/lib/websocket/server';

/**
 * @tool getTeamChannels
 * @description Get chat channels for a team
 * @param {string} slug - Team slug (from URL path)
 * @returns {Object} { channels: Array }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = params;
    const team = teamDb.getBySlug(slug);
    
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user is team member
    const membership = database.selectOne(
      'SELECT role FROM team_memberships WHERE team_id = @teamId AND user_id = @userId AND status = "active"',
      { teamId: team.id, userId: session.user.id }
    );

    if (!membership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const channels = chatDb.getTeamChannels(team.id);
    return NextResponse.json({ channels });
  } catch (error) {
    console.error('Channels GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createTeamChannel
 * @description Create a new chat channel for a team
 * @param {string} slug - Team slug (from URL path)
 * @param {string} name - Channel name (required)
 * @param {string} [description] - Channel description
 * @param {boolean} [isPrivate] - Whether channel is private (default: false)
 * @returns {Object} { channel: Object, message: string }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = params;
    const body = await request.json();
    const { name, description, type = 'text' } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Channel name is required' }, { status: 400 });
    }

    const team = teamDb.getBySlug(slug);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user can create channels (admin/owner)
    const membership = database.selectOne(
      'SELECT role FROM team_memberships WHERE team_id = @teamId AND user_id = @userId AND status = "active"',
      { teamId: team.id, userId: session.user.id }
    );

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const channelId = uuidv7();

    // Create channel
    chatDb.createChannel({
      id: channelId,
      teamId: team.id,
      name: name.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      description: description || null,
      type,
      createdBy: session.user.id
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'created',
      resourceType: 'channel',
      resourceId: channelId,
      teamId: team.id,
      metadata: { name, type }
    });

    // Get created channel
    const channels = chatDb.getTeamChannels(team.id);
    const createdChannel = channels.find(c => c.id === channelId);

    // Broadcast to team
    broadcast.channelCreated?.(team.id, createdChannel, session.user.id);

    return NextResponse.json({
      channel: createdChannel,
      message: 'Channel created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Channel creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}