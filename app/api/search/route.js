import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * GET /api/search
 * Universal search across tasks, projects, teams
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim();
    const type = searchParams.get('type'); // 'tasks', 'projects', 'teams', or null for all
    const limit = parseInt(searchParams.get('limit')) || 20;

    if (!query) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 });
    }

    const results = { tasks: [], projects: [], teams: [] };

    // Search tasks
    if (!type || type === 'tasks') {
      const tasks = database.select(
        `SELECT id, title, description, status, priority, due_date, created_at, 'task' as result_type
         FROM todos 
         WHERE user_id = @userId 
         AND (title LIKE @query OR description LIKE @query OR tags LIKE @query)
         ORDER BY 
           CASE WHEN title LIKE @exactQuery THEN 1 ELSE 2 END,
           created_at DESC
         LIMIT @limit`,
        { 
          userId: session.user.id, 
          query: `%${query}%`,
          exactQuery: `%${query}%`,
          limit: Math.min(limit, 10)
        }
      );
      results.tasks = tasks;
    }

    // Search projects  
    if (!type || type === 'projects') {
      const projects = database.select(
        `SELECT id, name as title, description, status, priority, due_date, created_at, 'project' as result_type
         FROM projects
         WHERE owner_user_id = @userId
         AND (name LIKE @query OR description LIKE @query)
         ORDER BY 
           CASE WHEN name LIKE @exactQuery THEN 1 ELSE 2 END,
           created_at DESC
         LIMIT @limit`,
        { 
          userId: session.user.id,
          query: `%${query}%`,
          exactQuery: `%${query}%`,
          limit: Math.min(limit, 10)
        }
      );
      results.projects = projects;
    }

    // Search teams (that user belongs to)
    if (!type || type === 'teams') {
      const teams = database.select(
        `SELECT DISTINCT t.id, t.name as title, t.description, 'active' as status, 'medium' as priority, 
                t.created_at, 'team' as result_type, tm.role
         FROM teams t
         JOIN team_memberships tm ON t.id = tm.team_id
         WHERE tm.user_id = @userId AND tm.status = 'active'
         AND (t.name LIKE @query OR t.description LIKE @query)
         ORDER BY 
           CASE WHEN t.name LIKE @exactQuery THEN 1 ELSE 2 END,
           t.created_at DESC
         LIMIT @limit`,
        { 
          userId: session.user.id,
          query: `%${query}%`,
          exactQuery: `%${query}%`,
          limit: Math.min(limit, 10)
        }
      );
      results.teams = teams;
    }

    // Calculate total count
    const totalResults = results.tasks.length + results.projects.length + results.teams.length;

    return NextResponse.json({
      query,
      totalResults,
      results
    });

  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}