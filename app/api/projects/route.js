import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { projectDb, activityDb, todoDb, swotDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

/**
 * @tool getProjects
 * @description Get list of projects with filtering and sorting
 * @param {string} [status] - Filter by status (active, completed, archived)  
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, name)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Max results to return
 * @returns {Object} { projects: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const status = searchParams.get('status');
    const orderBy = searchParams.get('orderBy') || 'created_at';
    const direction = searchParams.get('direction') || 'desc';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null;

    const projects = projectDb.getForUser(session.user.id, teamId, { status, orderBy, direction, limit });

    return NextResponse.json({ projects, total: projects.length });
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
      parentId,
      estimation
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

    // Create tasks and SWOT if estimation data provided
    if (estimation && createdProject) {
      try {
        // Create SWOT analysis
        if (estimation.swotAnalysis) {
          const swotId = uuidv7();
          swotDb.create({
            id: swotId,
            projectId: projectId,
            strengths: JSON.stringify(estimation.swotAnalysis.strengths || []),
            weaknesses: JSON.stringify(estimation.swotAnalysis.weaknesses || []),
            opportunities: JSON.stringify(estimation.swotAnalysis.opportunities || []),
            threats: JSON.stringify(estimation.swotAnalysis.threats || [])
          });
        }
        
        // Create tasks from phases
        if (estimation.phases && Array.isArray(estimation.phases)) {
          for (const phase of estimation.phases) {
            if (phase.tasks && Array.isArray(phase.tasks)) {
              for (const task of phase.tasks) {
                const taskId = uuidv7();
                todoDb.create({
                  id: taskId,
                  projectId: projectId,
                  assigneeUserId: session.user.id,
                  title: task.name || task.title || task,
                  description: task.description || phase.name,
                  priority: task.priority || 'medium',
                  status: 'todo',
                  estimatedHours: task.estimatedTime || task.hours || 0,
                  tags: JSON.stringify([phase.name])
                });
              }
            }
          }
        }
      } catch (estimationError) {
        console.error('Error creating estimation data:', estimationError);
        // Don't fail the project creation if tasks/SWOT creation fails
      }
    }

    return NextResponse.json({
      project: createdProject,
      message: 'Project created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Projects POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}