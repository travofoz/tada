import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { projectDb, activityDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const projects = projectDb.getForUser(session.user.id);
    const project = projects.find(p => p.id === id);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (error) {
    console.error('Project GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, slug, color, status, priority, dueDate } = body;

    // Verify ownership
    const projects = projectDb.getForUser(session.user.id);
    const project = projects.find(p => p.id === id);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Update project
    projectDb.update(id, {
      name: name || project.name,
      description: description ?? project.description,
      slug: slug ?? project.slug,
      color: color || project.color,
      status: status || project.status,
      priority: priority || project.priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : project.dueDate
    });

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'updated',
      resourceType: 'project',
      resourceId: id,
      teamId: project.teamId || null,
      metadata: { name: name || project.name, changes: Object.keys(body) }
    });

    const updatedProjects = projectDb.getForUser(session.user.id);
    const updatedProject = updatedProjects.find(p => p.id === id);

    return NextResponse.json({ project: updatedProject });
  } catch (error) {
    console.error('Project PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Verify ownership
    const projects = projectDb.getForUser(session.user.id);
    const project = projects.find(p => p.id === id);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Delete project (cascade should handle related data)
    projectDb.delete(id);

    // Log activity
    const activityId = uuidv7();
    activityDb.create({
      id: activityId,
      actorUserId: session.user.id,
      actionType: 'deleted',
      resourceType: 'project',
      resourceId: id,
      teamId: project.teamId || null,
      metadata: { name: project.name }
    });

    return NextResponse.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Project DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}