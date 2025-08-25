import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { teamsService } from '@/lib/services/teams';

/**
 * @tool getTeams
 * @description Get teams for authenticated user (personal teams and memberships)
 * @param {string} [type] - Filter by type ('personal' for owned teams, 'memberships' for joined teams)
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, name)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @returns {Object} { teams: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const options = {
      orderBy: searchParams.get('orderBy') || 'created_at',
      direction: searchParams.get('direction') || 'desc'
    };

    let teams;
    if (type === 'personal') {
      teams = await teamsService.getPersonalTeams(session.user.id, options);
    } else if (type === 'memberships') {
      teams = await teamsService.getTeamMemberships(session.user.id, options);
    } else {
      // Get both personal teams and memberships
      const [personalTeams, membershipTeams] = await Promise.all([
        teamsService.getPersonalTeams(session.user.id, options),
        teamsService.getTeamMemberships(session.user.id, options)
      ]);
      teams = [...personalTeams, ...membershipTeams];
    }

    return NextResponse.json({ teams, total: teams.length });
    
  } catch (error) {
    console.error('Teams GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createTeam
 * @description Create a new personal team
 * @param {string} name - Team name (required)
 * @param {string} [description] - Team description
 * @param {string} slug - Team slug (required, must be unique)
 * @param {boolean} [isPublic] - Whether team is public
 * @returns {Object} { team: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const teamData = await request.json();
    const team = await teamsService.createTeam(session.user.id, teamData);

    return NextResponse.json({
      team,
      message: 'Team created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Teams POST error:', error);
    
    if (error.message.includes('required') || error.message.includes('already exists')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}