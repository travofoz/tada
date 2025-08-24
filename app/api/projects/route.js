import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth.js';
import { projectService } from '../../../lib/services/projects.js';

/**
 * @tool getProjects
 * @description Get list of projects with filtering and sorting
 * @param {string} [status] - Filter by status (active, completed, archived)  
 * @param {string} [orderBy] - Sort by field (created_at, updated_at, name)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @param {number} [limit] - Max results to return
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { projects: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId'), 
      status: searchParams.get('status'),
      orderBy: searchParams.get('orderBy') || 'created_at',
      direction: searchParams.get('direction') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null
    };

    const projects = await projectService.getProjects(session.user.id, options);
    return NextResponse.json({ projects, total: projects.length });

  } catch (error) {
    console.error('Projects GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createProject
 * @description Create a new project
 * @param {string} name - Project name (required)
 * @param {string} [description] - Project description
 * @param {string} [color] - Project color (hex)
 * @param {string} [methodology] - Project methodology (kanban, waterfall, custom)
 * @param {string} [priority] - Project priority (low, medium, high, urgent)
 * @param {string} [dueDate] - Project due date (ISO string)
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { project: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { teamId, orgId, ...projectData } = body;
    
    const options = { teamId, orgId };
    const project = await projectService.createProject(session.user.id, projectData, options);

    return NextResponse.json({
      project,
      message: 'Project created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Projects POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}