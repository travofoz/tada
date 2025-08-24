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
    
    // Build base query
    let sql = 'SELECT * FROM projects WHERE 1=1';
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
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${validateOrderBy(orderBy)} ${validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = validateLimit(limit);
      }
      
      return tadaDb.org(orgId).query(sql, params);
    } else if (teamId) {
      // Check team membership
      const membership = tadaDb.teams.queryOne(
        'SELECT role FROM team_members WHERE team_id = @teamId AND user_id = @userId',
        { teamId, userId }
      );
      
      if (!membership) {
        throw new Error('Access denied to team');
      }
      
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
      
      return tadaDb.teams.query(sql, params);
    } else {
      // Personal projects
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${validateOrderBy(orderBy)} ${validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = validateLimit(limit);
      }

      return tadaDb.user(userId).query(sql, params);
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
      methodology = 'kanban',
      dueDate,
      estimation
    } = projectData;

    // Validate required fields
    if (!name?.trim()) {
      throw new Error('Project name is required');
    }

    const projectId = uuidv7();
    
    // Determine database and create project
    if (orgId) {
      // Organization project
      const sql = `
        INSERT INTO org_projects (id, name, description, slug, color, status, priority, methodology, due_date, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: projectId,
        name: name.trim(),
        description: description || null,
        slug: slug || null,
        color,
        status,
        priority,
        methodology,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null
      };
      
      tadaDb.org(orgId).execute(sql, params);
    } else if (teamId) {
      // Team project
      const sql = `
        INSERT INTO teams (id, name, description, slug, color, status, priority, methodology, due_date, owner_user_id, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, @userId, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: projectId,
        name: name.trim(),
        description: description || null,
        slug: slug || null,
        color,
        status,
        priority,
        methodology,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        userId
      };
      
      tadaDb.teams.execute(sql, params);
    } else {
      // Personal project
      const sql = `
        INSERT INTO projects (id, name, description, slug, color, status, priority, methodology, due_date, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: projectId,
        name: name.trim(),
        description: description || null,
        slug: slug || null,
        color,
        status,
        priority,
        methodology,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null
      };
      
      tadaDb.user(userId).execute(sql, params);
    }

    // Handle AI estimation data if provided
    if (estimation) {
      await this.processEstimationData(projectId, userId, estimation, options);
    }

    // Return created project
    return this.getProject(projectId, userId, options);
  },

  /**
   * Get single project
   */
  async getProject(projectId, userId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = 'SELECT * FROM projects WHERE id = @projectId LIMIT 1';
    const params = { projectId };
    
    if (orgId) {
      return tadaDb.org(orgId).queryOne(sql, params);
    } else if (teamId) {
      return tadaDb.teams.queryOne(sql, params);
    } else {
      return tadaDb.user(userId).queryOne(sql, params);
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