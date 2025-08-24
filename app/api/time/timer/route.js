import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { timeTrackingService } from '@/lib/services/timetracking';

/**
 * @tool getRunningTimer
 * @description Get running timer for user
 * @param {string} [teamId] - Team ID for team timer
 * @param {string} [orgId] - Organization ID for org timer
 * @returns {Object} { timer: Object }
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

    const timers = await timeTrackingService.getRunningTimers(session.user.id, {
      teamId,
      orgId
    });

    // Return first timer (most recent) for backward compatibility
    const timer = timers.length > 0 ? timers[0] : null;

    return NextResponse.json({ timer, timers });
  } catch (error) {
    console.error('Timer GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool startTimer
 * @description Start a new timer for a task
 * @param {string} todoId - Task ID to start timer for (required)
 * @param {string} [projectId] - Project ID for context
 * @param {string} [description] - Description of work
 * @param {number} [hourlyRate] - Hourly rate for billing
 * @param {string} [teamId] - Team ID for team timer
 * @param {string} [orgId] - Organization ID for org timer
 * @returns {Object} { timer: Object, message: string }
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
      hourlyRate,
      teamId,
      orgId
    } = body;

    if (!todoId) {
      return NextResponse.json({ error: 'Task ID is required to start timer' }, { status: 400 });
    }

    const timer = await timeTrackingService.startTimer(session.user.id, todoId, {
      teamId,
      orgId,
      description,
      hourlyRate
    });

    return NextResponse.json({ 
      timer,
      message: 'Timer started successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Timer POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool stopTimer
 * @description Stop running timer for a task
 * @param {string} todoId - Task ID to stop timer for (required via query param)
 * @param {string} [description] - Final description for the session
 * @param {number} [hourlyRate] - Final hourly rate for the session
 * @param {string} [teamId] - Team ID for team timer
 * @param {string} [orgId] - Organization ID for org timer
 * @returns {Object} { session: Object, message: string }
 */
export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const todoId = searchParams.get('todoId');
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    
    let body = {};
    try {
      const text = await request.text();
      if (text) {
        body = JSON.parse(text);
      }
    } catch (err) {
      // No body provided, use query params only
    }
    
    const { description, hourlyRate } = body;

    if (!todoId) {
      return NextResponse.json({ error: 'Task ID is required to stop timer' }, { status: 400 });
    }

    const timeSession = await timeTrackingService.stopTimer(session.user.id, todoId, {
      teamId,
      orgId,
      description,
      hourlyRate
    });

    return NextResponse.json({ 
      session: timeSession,
      message: 'Timer stopped successfully'
    });

  } catch (error) {
    console.error('Timer DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}