import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { teamDb, database, userDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import crypto from 'crypto';

/**
 * @tool getTeamInvitations
 * @description Get pending invitations for a team (admin/owner only)
 * @param {string} slug - Team slug (from URL path)
 * Get team invitations (pending)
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

    // Check if user is team admin/owner
    const membership = database.selectOne(
      'SELECT role FROM team_memberships WHERE team_id = @teamId AND user_id = @userId AND status = "active"',
      { teamId: team.id, userId: session.user.id }
    );

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Get pending invitations
    const invitations = database.select(
      `SELECT ti.*, u.name as invited_by_name 
       FROM team_invitations ti
       JOIN users u ON ti.invited_by = u.id
       WHERE ti.team_id = @teamId AND ti.accepted_at IS NULL AND ti.rejected_at IS NULL
       ORDER BY ti.created_at DESC`,
      { teamId: team.id }
    );

    return NextResponse.json({ invitations });
  } catch (error) {
    console.error('Team invitations GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool sendTeamInvitation
 * @description Send invitation to join a team
 * @param {string} slug - Team slug (from URL path)
 * @param {string} email - Email address to invite (required)
 * @param {string} [role] - Member role (member, admin) - default: member
 * Invite user to team
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = params;
    const body = await request.json();
    const { email, role = 'member', permissions = [] } = body;

    // Validate email
    if (!email?.trim()) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const team = teamDb.getBySlug(slug);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user can invite (admin/owner)
    const membership = database.selectOne(
      'SELECT role FROM team_memberships WHERE team_id = @teamId AND user_id = @userId AND status = "active"',
      { teamId: team.id, userId: session.user.id }
    );

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Check if user already exists and is team member
    const existingUser = userDb.findByEmail(email.toLowerCase().trim());
    if (existingUser) {
      const existingMembership = database.selectOne(
        'SELECT * FROM team_memberships WHERE team_id = @teamId AND user_id = @userId',
        { teamId: team.id, userId: existingUser.id }
      );
      
      if (existingMembership) {
        return NextResponse.json({ error: 'User already in team' }, { status: 409 });
      }
    }

    // Check if invitation already exists
    const existingInvitation = database.selectOne(
      'SELECT * FROM team_invitations WHERE team_id = @teamId AND email = @email AND accepted_at IS NULL AND rejected_at IS NULL',
      { teamId: team.id, email: email.toLowerCase().trim() }
    );

    if (existingInvitation) {
      return NextResponse.json({ error: 'Invitation already sent' }, { status: 409 });
    }

    // Create invitation
    const invitationId = uuidv7();
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    database.insert(
      `INSERT INTO team_invitations (id, team_id, email, role, permissions, invited_by, token, expires_at)
       VALUES (@id, @teamId, @email, @role, @permissions, @invitedBy, @token, @expiresAt)`,
      {
        id: invitationId,
        teamId: team.id,
        email: email.toLowerCase().trim(),
        role,
        permissions: JSON.stringify(permissions),
        invitedBy: session.user.id,
        token,
        expiresAt: expiresAt.toISOString()
      }
    );

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'invited',
      resourceType: 'team',
      resourceId: team.id,
      teamId: team.id,
      metadata: { email, role, invitedBy: session.user.name }
    });

    // Get created invitation
    const invitation = database.selectOne(
      `SELECT ti.*, u.name as invited_by_name
       FROM team_invitations ti
       JOIN users u ON ti.invited_by = u.id
       WHERE ti.id = @id`,
      { id: invitationId }
    );

    // TODO: Send email notification
    // await sendInvitationEmail(invitation, team);

    return NextResponse.json({
      invitation,
      invitationUrl: `${process.env.NEXTAUTH_URL}/invitations/${token}`,
      message: 'Invitation sent successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Team invitation POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}