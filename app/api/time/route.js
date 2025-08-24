import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { timeTrackingService } from '@/lib/services/timetracking';
import { tadaDb } from '@/lib/database/tada-db';

/**
 * @tool getTimeSessions
 * @description Get time sessions for user with filtering options
 * @param {string} [todoId] - Filter by task ID
 * @param {string} [projectId] - Filter by project ID
 * @param {string} [startDate] - Filter by start date
 * @param {string} [endDate] - Filter by end date
 * @param {number} [limit] - Max results to return
 * @param {string} [teamId] - Team ID for team time tracking
 * @param {string} [orgId] - Organization ID for org time tracking
 * @returns {Object} { sessions: Array, total: number, stats?: Object }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const todoId = searchParams.get('todoId');
    const projectId = searchParams.get('projectId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : 50;
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');

    let sessions;
    
    if (todoId) {
      sessions = await timeTrackingService.getTaskTimeSessions(session.user.id, todoId, {
        teamId,
        orgId,
        limit
      });
    } else if (projectId) {
      sessions = await timeTrackingService.getProjectTimeSessions(session.user.id, projectId, {
        teamId,
        orgId,
        limit
      });
    } else {
      // Get general time statistics with date filtering
      const statsOptions = { teamId, orgId, startDate, endDate };
      const stats = await timeTrackingService.getTimeStats(session.user.id, statsOptions);
      
      // Get recent sessions with user query builder
      const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(session.user.id);
      const queryObj = {
        orderBy: { start_time: 'desc' },
        limit
      };
      
      if (startDate || endDate || (orgId || teamId)) {
        queryObj.where = {};
        if (startDate) queryObj.where.start_time = { '>=': startDate };
        if (endDate) {
          queryObj.where.end_time = queryObj.where.end_time || {};
          queryObj.where.end_time['<='] = endDate;
        }
        if (orgId || teamId) queryObj.where.user_id = session.user.id;
      }
      
      sessions = await db.select('time_sessions', queryObj);
      
      return NextResponse.json({ 
        sessions,
        total: sessions.length,
        stats 
      });
    }

    return NextResponse.json({ 
      sessions,
      total: sessions.length 
    });
  } catch (error) {
    console.error('Time GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createTimeSession
 * @description Create a new time session (manual entry)
 * @param {string} todoId - Task ID for the time session (required if no projectId)
 * @param {string} [projectId] - Project ID for general time tracking
 * @param {string} description - Description of work performed
 * @param {string} startTime - ISO start time (required)
 * @param {string} endTime - ISO end time (required)
 * @param {number} [hourlyRate] - Hourly rate for billing
 * @param {boolean} [billable] - Whether session is billable (default: true)
 * @param {string} [teamId] - Team ID for team time tracking
 * @param {string} [orgId] - Organization ID for org time tracking
 * @returns {Object} { session: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      todoId,
      projectId,
      description,
      startTime,
      endTime,
      hourlyRate,
      billable = true,
      teamId,
      orgId
    } = body;

    // Validate required fields
    if (!startTime || !endTime) {
      return NextResponse.json({ error: 'Start time and end time are required' }, { status: 400 });
    }

    if (!todoId && !projectId) {
      return NextResponse.json({ error: 'Task ID or Project ID is required' }, { status: 400 });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (end <= start) {
      return NextResponse.json({ error: 'End time must be after start time' }, { status: 400 });
    }

    // Create manual time session using database layer directly for complex data structure
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(session.user.id);
    const duration = Math.floor((end - start) / 1000); // seconds
    
    const sessionData = {
      task_id: todoId || null,
      project_id: projectId || null,
      description: description || null,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      duration_seconds: duration,
      hourly_rate: hourlyRate || null,
      billable: billable ? 1 : 0
    };
    
    // Add user_id for org/team sessions
    if (orgId || teamId) {
      sessionData.user_id = session.user.id;
    }
    
    const createdSession = await db.insert('time_sessions', sessionData);

    return NextResponse.json({ 
      session: createdSession,
      message: 'Time session created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Time POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}