import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { projectDb, activityDb, todoDb, swotDb, database } from '@/lib/database/db';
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
      estimation,
      methodology = 'kanban'
    } = body;


    // Validate required fields
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const projectId = uuidv7();
    
    // Debug session and user info
    console.log('Session user:', JSON.stringify(session.user, null, 2));
    console.log('Creating project for user ID:', session.user.id);
    console.log('Estimation data received:', {
      hasEstimation: !!estimation,
      hasSwot: !!(estimation?.swot || estimation?.swotAnalysis),
      hasPhases: !!(estimation?.phases),
      hasTasks: !!(estimation?.tasks),
      taskCount: estimation?.tasks?.length || 0,
      swotKeys: estimation?.swot ? Object.keys(estimation.swot) : []
    });
    
    // Create project
    database.insert(
      `INSERT INTO projects (id, owner_user_id, team_id, parent_id, name, description, slug, color, status, priority, due_date, methodology) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        session.user.id,
        teamId || null,
        parentId || null,
        name.trim(),
        description || null,
        slug || null,
        color,
        status,
        priority,
        dueDate ? new Date(dueDate).toISOString() : null,
        methodology
      ]
    );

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
        // Create SWOT analysis items
        if (estimation.swot || estimation.swotAnalysis) {
          const swotData = estimation.swot || estimation.swotAnalysis;
          
          // Create individual SWOT items for each category
          if (swotData.strengths && Array.isArray(swotData.strengths)) {
            for (const strength of swotData.strengths) {
              const swotId = uuidv7();
              swotDb.create({
                id: swotId,
                userId: session.user.id,
                projectId: projectId,
                category: 'strength',
                title: strength,
                description: strength,
                aiGenerated: true,
                source: 'ai-estimation'
              });
            }
          }
          
          if (swotData.weaknesses && Array.isArray(swotData.weaknesses)) {
            for (const weakness of swotData.weaknesses) {
              const swotId = uuidv7();
              swotDb.create({
                id: swotId,
                userId: session.user.id,
                projectId: projectId,
                category: 'weakness',
                title: weakness,
                description: weakness,
                aiGenerated: true,
                source: 'ai-estimation'
              });
            }
          }
          
          if (swotData.opportunities && Array.isArray(swotData.opportunities)) {
            for (const opportunity of swotData.opportunities) {
              const swotId = uuidv7();
              swotDb.create({
                id: swotId,
                userId: session.user.id,
                projectId: projectId,
                category: 'opportunity',
                title: opportunity,
                description: opportunity,
                aiGenerated: true,
                source: 'ai-estimation'
              });
            }
          }
          
          if (swotData.threats && Array.isArray(swotData.threats)) {
            for (const threat of swotData.threats) {
              const swotId = uuidv7();
              swotDb.create({
                id: swotId,
                userId: session.user.id,
                projectId: projectId,
                category: 'threat',
                title: threat,
                description: threat,
                aiGenerated: true,
                source: 'ai-estimation'
              });
            }
          }
        }
        
        // Create lists and tasks from phases
        if (estimation.phases && Array.isArray(estimation.phases)) {
          for (const [index, phase] of estimation.phases.entries()) {
            // Create a list for each phase
            const listId = uuidv7();
            database.insert(
              'INSERT INTO lists (id, owner_user_id, project_id, name, description, position) VALUES (?, ?, ?, ?, ?, ?)',
              [listId, session.user.id, projectId, phase.name || `Phase ${index + 1}`, phase.description || '', index]
            );
            
            if (phase.tasks && Array.isArray(phase.tasks) && estimation.tasks) {
              // phase.tasks contains task IDs, need to find actual task objects
              for (const taskId of phase.tasks) {
                const taskObj = estimation.tasks.find(t => t.id === taskId);
                if (taskObj) {
                  const newTaskId = uuidv7();
                  todoDb.create({
                    id: newTaskId,
                    userId: session.user.id,
                    projectId: projectId,
                    listId: listId,
                    title: taskObj.name || taskObj.title || taskId,
                    description: taskObj.description || phase.name,
                    priority: taskObj.priority || 'medium',
                    status: 'pending'
                  });
                }
              }
            }
          }
        }
        
        // Also create tasks directly from estimation.tasks if no phases
        if (estimation.tasks && Array.isArray(estimation.tasks) && (!estimation.phases || estimation.phases.length === 0)) {
          // Create a default list for the tasks
          const listId = uuidv7();
          database.insert(
            'INSERT INTO lists (id, owner_user_id, project_id, name, description, position) VALUES (?, ?, ?, ?, ?, ?)',
            [listId, session.user.id, projectId, 'Project Tasks', 'Tasks generated from AI estimation', 0]
          );
          
          for (const task of estimation.tasks) {
            const taskId = uuidv7();
            todoDb.create({
              id: taskId,
              userId: session.user.id,
              projectId: projectId,
              listId: listId,
              title: task.name || task.title || task.id || 'Untitled Task',
              description: task.description || 'No description provided',
              priority: task.priority || 'medium',
              status: 'pending'
            });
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