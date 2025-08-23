import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { timeDb, database } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/time
 * Get time sessions for user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const todoId = searchParams.get('todoId');
    const startDate = searchParams.get('startDate');

    const filters = {};
    if (todoId) filters.todoId = todoId;
    if (startDate) filters.startDate = startDate;

    const sessions = timeDb.getSessions(session.user.id, filters);

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error('Time GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/time
 * Create a new time session (manual entry)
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
      billable = true
    } = body;

    // Validate required fields
    if (!startTime || !endTime) {
      return NextResponse.json({ error: 'Start time and end time are required' }, { status: 400 });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (end <= start) {
      return NextResponse.json({ error: 'End time must be after start time' }, { status: 400 });
    }

    const duration = Math.floor((end - start) / 1000); // seconds
    const sessionId = uuidv7();

    // Insert time session directly
    database.insert(
      `INSERT INTO time_sessions (id, user_id, todo_id, project_id, description, start_time, end_time, duration, hourly_rate, billable)
       VALUES (@id, @userId, @todoId, @projectId, @description, @startTime, @endTime, @duration, @hourlyRate, @billable)`,
      {
        id: sessionId,
        userId: session.user.id,
        todoId: todoId || null,
        projectId: projectId || null,
        description: description || null,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        duration,
        hourlyRate: hourlyRate || 0,
        billable
      }
    );

    const createdSession = database.selectOne(
      'SELECT * FROM time_sessions WHERE id = @id',
      { id: sessionId }
    );

    return NextResponse.json({ 
      session: createdSession,
      message: 'Time session created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Time POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}