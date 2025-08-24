import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database, teamDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * @tool getInvitationDetails
 * @description Get invitation details by token (for invitation acceptance page)
 * @param {string} token - Invitation token (from URL path)
 * @returns {Object} { invitation: Object }
 */
export async function GET(request, { params }) {
  try {
    const { token } = params;

    const invitation = database.selectOne(
      `SELECT ti.*, t.name as team_name, t.description as team_description, t.slug as team_slug,
              u.name as invited_by_name
       FROM team_invitations ti
       JOIN teams t ON ti.team_id = t.id
       JOIN users u ON ti.invited_by = u.id
       WHERE ti.token = @token AND ti.expires_at > datetime('now') 
       AND ti.accepted_at IS NULL AND ti.rejected_at IS NULL`,
      { token }
    );

    if (!invitation) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 });
    }

    // Don't expose sensitive data
    const { id, team_id, email, role, team_name, team_description, team_slug, invited_by_name, created_at } = invitation;
    
    return NextResponse.json({
      invitation: {
        id,
        team_id,
        email,
        role,
        team_name,
        team_description,
        team_slug,
        invited_by_name,
        created_at
      }
    });
  } catch (error) {
    console.error('Invitation GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool acceptInvitation
 * @description Accept a team invitation and join the team
 * @param {string} token - Invitation token (from URL path)
 * @returns {Object} { message: string, teamSlug: string }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Must be logged in to accept invitation' }, { status: 401 });
    }

    const { token } = params;

    const invitation = database.selectOne(
      `SELECT ti.*, t.name as team_name
       FROM team_invitations ti
       JOIN teams t ON ti.team_id = t.id
       WHERE ti.token = @token AND ti.expires_at > datetime('now') 
       AND ti.accepted_at IS NULL AND ti.rejected_at IS NULL`,
      { token }
    );

    if (!invitation) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 });
    }

    // Check if invitation email matches current user
    if (invitation.email.toLowerCase() !== session.user.email.toLowerCase()) {
      return NextResponse.json({ 
        error: 'This invitation is for a different email address' 
      }, { status: 403 });
    }

    // Check if user is already a member
    const existingMembership = database.selectOne(
      'SELECT * FROM team_memberships WHERE team_id = @teamId AND user_id = @userId',
      { teamId: invitation.team_id, userId: session.user.id }
    );

    if (existingMembership) {
      return NextResponse.json({ error: 'Already a team member' }, { status: 409 });
    }

    // Accept invitation - create membership and mark invitation as accepted
    const membershipId = uuidv7();
    
    database.transaction(() => {
      // Create team membership
      database.insert(
        `INSERT INTO team_memberships (id, team_id, user_id, role, permissions, invited_by, status, joined_at)
         VALUES (@id, @teamId, @userId, @role, @permissions, @invitedBy, 'active', CURRENT_TIMESTAMP)`,
        {
          id: membershipId,
          teamId: invitation.team_id,
          userId: session.user.id,
          role: invitation.role,
          permissions: invitation.permissions,
          invitedBy: invitation.invited_by
        }
      );

      // Mark invitation as accepted
      database.update(
        'UPDATE team_invitations SET accepted_at = CURRENT_TIMESTAMP WHERE id = @id',
        { id: invitation.id }
      );
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'joined',
      resourceType: 'team',
      resourceId: invitation.team_id,
      teamId: invitation.team_id,
      metadata: { 
        role: invitation.role,
        userName: session.user.name,
        invitedBy: invitation.invited_by_name
      }
    });

    return NextResponse.json({
      message: `Successfully joined ${invitation.team_name}!`,
      teamSlug: invitation.team_slug
    });

  } catch (error) {
    console.error('Invitation accept error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool rejectInvitation
 * @description Reject a team invitation
 * @param {string} token - Invitation token (from URL path)
 * @returns {Object} { message: string }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Must be logged in to reject invitation' }, { status: 401 });
    }

    const { token } = params;

    const invitation = database.selectOne(
      'SELECT * FROM team_invitations WHERE token = @token AND expires_at > datetime("now") AND accepted_at IS NULL AND rejected_at IS NULL',
      { token }
    );

    if (!invitation) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 });
    }

    // Check if invitation email matches current user
    if (invitation.email.toLowerCase() !== session.user.email.toLowerCase()) {
      return NextResponse.json({ 
        error: 'This invitation is for a different email address' 
      }, { status: 403 });
    }

    // Mark invitation as rejected
    database.update(
      'UPDATE team_invitations SET rejected_at = CURRENT_TIMESTAMP WHERE id = @id',
      { id: invitation.id }
    );

    return NextResponse.json({
      message: 'Invitation rejected'
    });

  } catch (error) {
    console.error('Invitation reject error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}