import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { timeDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/time/timer
 * Get running timer for user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const timer = timeDb.getRunningTimer(session.user.id);

    return NextResponse.json({ timer });
  } catch (error) {
    console.error('Timer GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/time/timer
 * Start a new timer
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
      hourlyRate
    } = body;

    // Check if user already has a running timer
    const existingTimer = timeDb.getRunningTimer(session.user.id);
    if (existingTimer) {
      return NextResponse.json({ 
        error: 'Timer already running',
        existingTimer 
      }, { status: 409 });
    }

    const timerId = uuidv7();

    // Start new timer
    timeDb.startTimer({
      id: timerId,
      userId: session.user.id,
      todoId: todoId || null,
      projectId: projectId || null,
      description: description || null,
      hourlyRate: hourlyRate || 0
    });

    const timer = timeDb.getRunningTimer(session.user.id);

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
 * DELETE /api/time/timer
 * Stop running timer
 */
export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has a running timer
    const existingTimer = timeDb.getRunningTimer(session.user.id);
    if (!existingTimer) {
      return NextResponse.json({ 
        error: 'No running timer found' 
      }, { status: 404 });
    }

    const sessionId = uuidv7();
    
    // Stop timer and create session
    const sessionData = timeDb.stopTimer(session.user.id, sessionId);

    return NextResponse.json({ 
      session: sessionData,
      message: 'Timer stopped successfully'
    });

  } catch (error) {
    console.error('Timer DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}