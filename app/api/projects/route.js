import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth.js';
import { tadaDb } from '../../../lib/database/tada-db.js';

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

    // Get projects from unified task architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Build where conditions
    const where = { is_project: true };
    if (options.status) where.status = options.status;
    
    // Get projects (tasks with is_project = true)
    console.log('DEBUG: Query where =', where);
    console.log('DEBUG: Querying database for user:', session.user.id);
    const rawProjects = userDb.select('tasks', {
      where,
      orderBy: { [options.orderBy]: options.direction },
      limit: options.limit
    });
    console.log('DEBUG: Raw projects =', rawProjects);
    const projects = rawProjects.map(project => ({
      ...project,
      tags: JSON.parse(project.tags || '[]'),
      settings: JSON.parse(project.settings || '{}'),
      metadata: JSON.parse(project.metadata || '{}')
    }));
    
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
 * @param {string} [methodology] - Project methodology (board, waterfall, custom)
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
    // Create project using unified task architecture
    const userDb = tadaDb.user(session.user.id);
    
    const projectTask = {
      id: crypto.randomUUID(),
      parent_id: null, // Root level
      title: projectData.name,
      description: projectData.description || null,
      status: 'active',
      priority: projectData.priority || 'medium',
      due_date: projectData.dueDate || null,
      estimated_hours: null,
      actual_hours: 0,
      position: 0,
      tags: JSON.stringify([]),
      is_project: true, // This makes it a project
      slug: projectData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      color: projectData.color || '#3b82f6',
      methodology: projectData.methodology || 'board',
      checklist: JSON.stringify([]),
      settings: JSON.stringify({}),
      metadata: JSON.stringify({}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    userDb.insert('tasks', projectTask);
    const project = userDb.selectOne('tasks', { where: { id: projectTask.id } });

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