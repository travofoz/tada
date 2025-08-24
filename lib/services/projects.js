import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Project service layer
 * Business logic for project operations
 */

export const projectService = {
  /**
   * Get projects for user with permission checks
   */
  async getProjects(userId, options = {}) {
    const { teamId, orgId, status, orderBy = 'created_at', direction = 'desc', limit } = options;
    const params = {};

    // Route to appropriate database with permission checks
    if (orgId) {
      // Check org membership
      const membership = tadaDb.system.queryOne(
        'SELECT role FROM organization_members WHERE org_id = @orgId AND user_id = @userId',
        { orgId, userId }
      );
      
      if (!membership) {
        throw new Error('Access denied to organization');
      }
      
      let sql = 'SELECT * FROM org_projects WHERE 1=1';
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${validateOrderBy(orderBy)} ${validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = validateLimit(limit);
      }
      
      return tadaDb.org(orgId).select('org_projects', sql, params);
    } else if (teamId) {
      // Check team membership
      const membership = tadaDb.teams.queryOne(
        'SELECT role FROM team_members WHERE team_id = @teamId AND user_id = @userId',
        { teamId, userId }
      );
      
      if (!membership) {
        throw new Error('Access denied to team');
      }
      
      let sql = 'SELECT * FROM projects WHERE user_id = @userId';
      params.userId = userId;
      
      sql += ' AND team_id = @teamId';
      params.teamId = teamId;
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${validateOrderBy(orderBy)} ${validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = validateLimit(limit);
      }
      
      return tadaDb.teams.select('projects', sql, params);
    } else {
      // Personal projects - user database is already scoped to user
      let sql = 'SELECT * FROM projects WHERE 1=1';
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${validateOrderBy(orderBy)} ${validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = validateLimit(limit);
      }

      return tadaDb.user(userId).select('projects', sql, params);
    }
  },

  /**
   * Create new project
   */
  async createProject(userId, projectData, options = {}) {
    const { teamId, orgId } = options;
    
    const {
      name,
      description,
      slug,
      color = '#3b82f6',
      status = 'active',
      priority = 'medium',
      methodology = 'board',
      dueDate,
      estimation
    } = projectData;

    // Validate required fields
    if (!name?.trim()) {
      throw new Error('Project name is required');
    }

    const projectId = uuidv7();
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      // Create project
      if (orgId) {
        await db.insert('org_projects', {
          id: projectId,
          name: name.trim(),
          description: description || null,
          slug: slug || null,
          color,
          status,
          priority,
          methodology,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          created_at: new Date().toISOString()
        });
      } else if (teamId) {
        await db.insert('projects', {
          id: projectId,
          name: name.trim(),
          description: description || null,
          slug: slug || null,
          color,
          status,
          priority,
          methodology,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          owner_user_id: userId,
          created_at: new Date().toISOString()
        });
      } else {
        await db.insert('projects', {
          id: projectId,
          name: name.trim(),
          description: description || null,
          slug: slug || null,
          color,
          status,
          priority,
          methodology,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          created_at: new Date().toISOString()
        });
      }

      // Handle AI estimation data if provided
      if (estimation) {
        await this.processEstimationData(projectId, userId, estimation, options);
      }
      
      // Return created project
      return this.getProject(projectId, userId, options);
    });
  },

  /**
   * Get single project
   */
  async getProject(projectId, userId, options = {}) {
    const { teamId, orgId } = options;
    const params = { projectId };
    
    if (orgId) {
      const sql = 'SELECT * FROM org_projects WHERE id = @projectId LIMIT 1';
      return tadaDb.org(orgId).selectOne('org_projects', sql, params);
    } else if (teamId) {
      const sql = 'SELECT * FROM projects WHERE id = @projectId LIMIT 1';
      return tadaDb.teams.selectOne('projects', sql, params);
    } else {
      const sql = 'SELECT * FROM projects WHERE id = @projectId LIMIT 1';
      return tadaDb.user(userId).selectOne('projects', sql, params);
    }
  },

  /**
   * Process AI estimation data (SWOT, tasks, etc.)
   */
  async processEstimationData(projectId, userId, estimation, options = {}) {
    // This would handle creating tasks, SWOT analysis, etc.
    // Moving the complex estimation logic here
    console.log('Processing estimation data for project:', projectId);
    // TODO: Implement estimation processing
  }
};

// Validation helpers
function validateOrderBy(orderBy) {
  const allowed = ['created_at', 'updated_at', 'name', 'due_date', 'priority', 'status'];
  return allowed.includes(orderBy) ? orderBy : 'created_at';
}

function validateDirection(direction) {
  return direction?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
}

function validateLimit(limit) {
  const num = parseInt(limit);
  return (Number.isInteger(num) && num > 0 && num <= 1000) ? num : 50;
}