import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { projectDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * GET /api/projects
 * Get projects for authenticated user
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    const projects = projectDb.getForUser(session.user.id, teamId);

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Projects GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/projects
 * Create a new project
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      slug,
      color = '#3b82f6',
      status = 'active',
      priority = 'medium',
      dueDate,
      teamId,
      parentId
    } = body;

    // Validate required fields
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const projectId = uuidv7();
    
    // Debug session and user info
    console.log('Session user:', JSON.stringify(session.user, null, 2));
    console.log('Creating project for user ID:', session.user.id);
    
    // Create project
    projectDb.create({
      id: projectId,
      ownerUserId: session.user.id,
      teamId: teamId || null,
      parentId: parentId || null,
      name: name.trim(),
      description: description || null,
      slug: slug || null,
      color,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'created',
      resourceType: 'project',
      resourceId: projectId,
      teamId: teamId || null,
      metadata: { name, status, priority }
    });

    // Get created project
    const projects = projectDb.getForUser(session.user.id, teamId);
    const createdProject = projects.find(p => p.id === projectId);

    return NextResponse.json({
      project: createdProject,
      message: 'Project created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Projects POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}