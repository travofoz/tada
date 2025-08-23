import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { activityDb } from '@/lib/database/db';

/**
 * GET /api/activities
 * Get activities for user/team
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const limit = parseInt(searchParams.get('limit')) || 50;

    let activities = [];
    
    if (teamId) {
      activities = activityDb.getForTeam(teamId, limit);
    } else {
      // Get activities for user's owned resources (simplified for now)
      activities = activityDb.getForUser(session.user.id, limit);
    }

    return NextResponse.json({ activities });
  } catch (error) {
    console.error('Activities GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}