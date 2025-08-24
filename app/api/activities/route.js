import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { activityService } from '@/lib/services/activities';

/**
 * @tool getActivities
 * @description Get activities for user, team, or organization
 * @param {string} [teamId] - Team ID for team activities
 * @param {string} [orgId] - Organization ID for org activities
 * @param {number} [limit] - Max results to return (default: 50)
 * @param {string} [actionType] - Filter by action type (created, updated, deleted, etc.)
 * @param {string} [resourceType] - Filter by resource type (project, task, etc.)
 * @returns {Object} { activities: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    const limit = parseInt(searchParams.get('limit')) || 50;
    const actionType = searchParams.get('actionType');
    const resourceType = searchParams.get('resourceType');

    const options = { limit, actionType, resourceType };
    let activities;
    
    if (orgId) {
      activities = await activityService.getOrgActivities(orgId, { ...options, teamId });
    } else if (teamId) {
      activities = await activityService.getTeamActivities(teamId, options);
    } else {
      activities = await activityService.getUserActivities(session.user.id, options);
    }

    return NextResponse.json({ activities, total: activities.length });
  } catch (error) {
    console.error('Activities GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}