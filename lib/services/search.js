import { tadaDb } from '@/lib/database/tada-db';
import { teamService } from './teams.js';

/**
 * Search service layer
 * Business logic for universal search across resources
 */
export const searchService = {
  /**
   * Universal search across tasks, projects, and teams
   */
  async universalSearch(userId, query, options = {}) {
    const { type, limit = 20, teamId, orgId } = options;
    
    if (!query?.trim()) {
      throw new Error('Search query is required');
    }
    
    const searchQuery = query.trim();
    const results = { tasks: [], projects: [], teams: [] };
    
    // Search tasks
    if (!type || type === 'tasks') {
      results.tasks = await this.searchTasks(userId, searchQuery, {
        limit: Math.min(limit, 10),
        teamId,
        orgId
      });
    }
    
    // Search projects
    if (!type || type === 'projects') {
      results.projects = await this.searchProjects(userId, searchQuery, {
        limit: Math.min(limit, 10),
        teamId,
        orgId
      });
    }
    
    // Search teams (if not in org context)
    if (!orgId && (!type || type === 'teams')) {
      results.teams = await this.searchTeams(userId, searchQuery, {
        limit: Math.min(limit, 10)
      });
    }
    
    const totalResults = results.tasks.length + results.projects.length + results.teams.length;
    
    return {
      query: searchQuery,
      totalResults,
      results
    };
  },

  /**
   * Search tasks by title, description, and tags (unified architecture)
   */
  async searchTasks(userId, query, options = {}) {
    const { limit = 10, teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_tasks' : 'tasks';
    
    // Use raw SQL for complex LIKE searches with ordering - exclude projects
    const sql = `
      SELECT id, title, description, status, priority, due_date, created_at, 'task' as result_type
      FROM ${tableName}
      WHERE (title LIKE @query OR description LIKE @query OR tags LIKE @query)
      AND (is_project IS NULL OR is_project = FALSE)
      ORDER BY 
        CASE WHEN title LIKE @exactQuery THEN 1 ELSE 2 END,
        created_at DESC
      LIMIT @limit
    `;
    
    return db.select(tableName, sql, {
      query: `%${query}%`,
      exactQuery: `%${query}%`,
      limit
    });
  },

  /**
   * Search projects by title and description (unified architecture)
   */
  async searchProjects(userId, query, options = {}) {
    const { limit = 10, teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_tasks' : 'tasks';
    
    // Use raw SQL for complex LIKE searches with ordering - only projects
    const sql = `
      SELECT id, title, description, status, priority, due_date, created_at, 'project' as result_type
      FROM ${tableName}
      WHERE (title LIKE @query OR description LIKE @query)
      AND is_project = TRUE
      ORDER BY 
        CASE WHEN title LIKE @exactQuery THEN 1 ELSE 2 END,
        created_at DESC
      LIMIT @limit
    `;
    
    return db.select(tableName, sql, {
      query: `%${query}%`,
      exactQuery: `%${query}%`,
      limit
    });
  },

  /**
   * Search teams by name and description
   */
  async searchTeams(userId, query, options = {}) {
    const { limit = 10 } = options;
    
    // Search teams user is a member of
    const sql = `
      SELECT DISTINCT t.id, t.name as title, t.description, 'active' as status, 
                     'medium' as priority, t.created_at, 'team' as result_type, tm.role
      FROM teams t
      JOIN team_members tm ON t.id = tm.team_id
      WHERE tm.user_id = @userId
      AND (t.name LIKE @query OR t.description LIKE @query)
      ORDER BY 
        CASE WHEN t.name LIKE @exactQuery THEN 1 ELSE 2 END,
        t.created_at DESC
      LIMIT @limit
    `;
    
    return tadaDb.teams.select('teams', sql, {
      userId,
      query: `%${query}%`,
      exactQuery: `%${query}%`,
      limit
    });
  },

  /**
   * Search within a specific resource type
   */
  async searchByType(userId, query, type, options = {}) {
    const { limit = 20, teamId, orgId } = options;
    
    switch (type) {
      case 'tasks':
        return this.searchTasks(userId, query, { limit, teamId, orgId });
      case 'projects':
        return this.searchProjects(userId, query, { limit, teamId, orgId });
      case 'teams':
        if (!orgId) {
          return this.searchTeams(userId, query, { limit });
        }
        return [];
      default:
        throw new Error('Invalid search type. Must be tasks, projects, or teams');
    }
  },

  /**
   * Get recent searches for user
   */
  async getRecentSearches(userId, options = {}) {
    const { limit = 10 } = options;
    
    return tadaDb.user(userId).select('user_search_history', {
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Save search query to history
   */
  async saveSearchHistory(userId, query) {
    if (!query?.trim()) {
      return;
    }
    
    const searchQuery = query.trim();
    
    // Check if this exact search already exists recently
    const existing = await tadaDb.user(userId).selectOne('user_search_history', {
      where: { query: searchQuery },
      orderBy: { created_at: 'desc' }
    });
    
    if (existing) {
      // Update timestamp instead of creating duplicate
      await tadaDb.user(userId).update('user_search_history', 
        { created_at: new Date().toISOString() },
        { id: existing.id }
      );
    } else {
      // Create new search history entry
      const searchId = import('uuidv7').then(({ uuidv7 }) => uuidv7());
      
      await tadaDb.user(userId).insert('user_search_history', {
        id: await searchId,
        query: searchQuery,
        created_at: new Date().toISOString()
      });
    }
  },

  /**
   * Advanced search with filters
   */
  async advancedSearch(userId, query, filters = {}, options = {}) {
    const {
      status,
      priority,
      dateFrom,
      dateTo,
      createdBy,
      assignedTo,
      limit = 20,
      teamId,
      orgId
    } = { ...filters, ...options };
    
    const results = { tasks: [], projects: [] };
    
    // Advanced task search with filters
    if (!filters.type || filters.type === 'tasks') {
      const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
      const tableName = orgId ? 'org_tasks' : 'tasks';
      
      let whereConditions = ['(title LIKE @query OR description LIKE @query)'];
      const params = { query: `%${query}%`, limit: Math.min(limit, 10) };
      
      if (status) {
        whereConditions.push('status = @status');
        params.status = status;
      }
      
      if (priority) {
        whereConditions.push('priority = @priority');
        params.priority = priority;
      }
      
      if (dateFrom) {
        whereConditions.push('created_at >= @dateFrom');
        params.dateFrom = dateFrom;
      }
      
      if (dateTo) {
        whereConditions.push('created_at <= @dateTo');
        params.dateTo = dateTo;
      }
      
      const sql = `
        SELECT id, title, description, status, priority, due_date, created_at, 'task' as result_type
        FROM ${tableName}
        WHERE ${whereConditions.join(' AND ')}
        ORDER BY created_at DESC
        LIMIT @limit
      `;
      
      results.tasks = await db.select(tableName, sql, params);
    }
    
    // Advanced project search with filters
    if (!filters.type || filters.type === 'projects') {
      const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
      const tableName = orgId ? 'org_projects' : 'projects';
      
      let whereConditions = ['(name LIKE @query OR description LIKE @query)'];
      const params = { query: `%${query}%`, limit: Math.min(limit, 10) };
      
      if (status) {
        whereConditions.push('status = @status');
        params.status = status;
      }
      
      if (priority) {
        whereConditions.push('priority = @priority');
        params.priority = priority;
      }
      
      if (dateFrom) {
        whereConditions.push('created_at >= @dateFrom');
        params.dateFrom = dateFrom;
      }
      
      if (dateTo) {
        whereConditions.push('created_at <= @dateTo');
        params.dateTo = dateTo;
      }
      
      const sql = `
        SELECT id, name as title, description, status, priority, due_date, created_at, 'project' as result_type
        FROM ${tableName}
        WHERE ${whereConditions.join(' AND ')}
        ORDER BY created_at DESC
        LIMIT @limit
      `;
      
      results.projects = await db.select(tableName, sql, params);
    }
    
    const totalResults = results.tasks.length + results.projects.length;
    
    return {
      query,
      totalResults,
      results,
      filters
    };
  }
};