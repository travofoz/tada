import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

/**
 * @tool getProject
 * @description Get a specific project by ID
 * @param {string} id - Project ID
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { project: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    // Get project from unified task architecture
    const userDb = tadaDb.user(session.user.id);
    const project = userDb.selectOne('tasks', { 
      where: { id, is_project: true }
    });
    
    if (project) {
      // Hydrate JSON fields
      project.tags = JSON.parse(project.tags || '[]');
      project.settings = JSON.parse(project.settings || '{}');
      project.metadata = JSON.parse(project.metadata || '{}');
    }

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (error) {
    console.error('Project GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateProject
 * @description Update a specific project
 * @param {string} id - Project ID
 * @param {string} [name] - Project name
 * @param {string} [description] - Project description
 * @param {string} [slug] - Project slug
 * @param {string} [color] - Project color
 * @param {string} [status] - Project status (active, completed, archived)
 * @param {string} [priority] - Project priority (low, medium, high, urgent)
 * @param {string} [dueDate] - Project due date (ISO string)
 * @param {string} [methodology] - Project methodology
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { project: Object, message: string }
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { teamId, orgId, ...projectUpdates } = body;
    const options = { teamId, orgId };

    // Update project in unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Prepare update data
    const updateData = { ...projectUpdates, updated_at: new Date().toISOString() };
    
    // Handle name -> title mapping
    if (projectUpdates.name) {
      updateData.title = projectUpdates.name;
      delete updateData.name;
    }
    
    // Handle JSON fields
    if (projectUpdates.tags) updateData.tags = JSON.stringify(projectUpdates.tags);
    if (projectUpdates.settings) updateData.settings = JSON.stringify(projectUpdates.settings);
    if (projectUpdates.metadata) updateData.metadata = JSON.stringify(projectUpdates.metadata);
    
    userDb.update('tasks', updateData, { id });
    
    // Get updated project
    const project = userDb.selectOne('tasks', { where: { id, is_project: true } });
    if (project) {
      project.tags = JSON.parse(project.tags || '[]');
      project.settings = JSON.parse(project.settings || '{}');
      project.metadata = JSON.parse(project.metadata || '{}');
    }

    return NextResponse.json({ 
      project,
      message: 'Project updated successfully'
    });
  } catch (error) {
    console.error('Project PUT error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    if (error.message.includes('No valid fields')) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteProject
 * @description Delete a specific project
 * @param {string} id - Project ID
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { message: string }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    // Delete project from unified architecture
    const userDb = tadaDb.user(session.user.id);
    
    // Check if project exists first
    const existingProject = userDb.selectOne('tasks', { where: { id, is_project: true } });
    if (!existingProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    
    // Delete project (CASCADE will handle children)
    const result = userDb.delete('tasks', { id });
    
    if (result.changes === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Project DELETE error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}