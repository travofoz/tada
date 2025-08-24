import { multiDb } from './multi-db.js';

/**
 * Projects database interface
 * Handles CRUD operations for projects across all database contexts
 * Uses parameterized queries for safety
 */

export const projectsDb = {
  /**
   * Get projects for user with context-aware database routing
   */
  async getForUser(userId, options = {}) {
    const { teamId, orgId, status, orderBy = 'created_at', direction = 'desc', limit } = options;
    
    // Validate inputs
    if (!userId || typeof userId !== 'string') {
      throw new Error('Invalid userId');
    }
    
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = {};
    
    // Route to appropriate database and add filters
    if (orgId) {
      // Organization projects
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${this.validateOrderBy(orderBy)} ${this.validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = this.validateLimit(limit);
      }
      
      return multiDb.org(orgId).query(sql, params);
    } else if (teamId) {
      // Team projects  
      sql += ' AND team_id = @teamId';
      params.teamId = teamId;
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${this.validateOrderBy(orderBy)} ${this.validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = this.validateLimit(limit);
      }
      
      return multiDb.teams.query(sql, params);
    } else {
      // Personal projects
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      sql += ` ORDER BY ${this.validateOrderBy(orderBy)} ${this.validateDirection(direction)}`;
      
      if (limit) {
        sql += ' LIMIT @limit';
        params.limit = this.validateLimit(limit);
      }
      
      return multiDb.user(userId).query(sql, params);
    }
  },

  /**
   * Get single project by ID
   */
  async getById(projectId, userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!projectId || !userId) {
      throw new Error('Invalid projectId or userId');
    }
    
    const sql = 'SELECT * FROM projects WHERE id = @projectId LIMIT 1';
    const params = { projectId };
    
    if (orgId) {
      return multiDb.org(orgId).queryOne(sql, params);
    } else if (teamId) {
      return multiDb.teams.queryOne(sql, params);
    } else {
      return multiDb.user(userId).queryOne(sql, params);
    }
  },

  /**
   * Create new project
   */
  async create(projectData, userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!userId || !projectData.name) {
      throw new Error('Invalid project data');
    }
    
    const {
      id,
      name,
      description,
      slug,
      color = '#3b82f6',
      status = 'active',
      priority = 'medium',
      methodology = 'kanban',
      dueDate,
      settings = '{}'
    } = projectData;
    
    // Determine which database to use and what table structure
    if (orgId) {
      // Organization project
      const sql = `
        INSERT INTO org_projects (id, name, description, slug, color, status, priority, methodology, due_date, settings, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, @settings, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: id || require('uuidv7').uuidv7(),
        name,
        description,
        slug,
        color,
        status,
        priority,
        methodology,
        dueDate,
        settings: JSON.stringify(settings)
      };
      
      return multiDb.org(orgId).execute(sql, params);
    } else if (teamId) {
      // Team project
      const sql = `
        INSERT INTO teams (id, name, description, slug, color, status, priority, methodology, due_date, owner_user_id, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, @userId, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: id || require('uuidv7').uuidv7(),
        name,
        description,
        slug,
        color,
        status,
        priority,
        methodology,
        dueDate,
        userId
      };
      
      return multiDb.teams.execute(sql, params);
    } else {
      // Personal project
      const sql = `
        INSERT INTO projects (id, name, description, slug, color, status, priority, methodology, due_date, settings, created_at)
        VALUES (@id, @name, @description, @slug, @color, @status, @priority, @methodology, @dueDate, @settings, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: id || require('uuidv7').uuidv7(),
        name,
        description,
        slug,
        color,
        status,
        priority,
        methodology,
        dueDate,
        settings: JSON.stringify(settings)
      };
      
      return multiDb.user(userId).execute(sql, params);
    }
  },

  /**
   * Update project
   */
  async update(projectId, updates, userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!projectId || !userId) {
      throw new Error('Invalid projectId or userId');
    }
    
    const allowedFields = ['name', 'description', 'slug', 'color', 'status', 'priority', 'methodology', 'due_date', 'settings'];
    const updateFields = [];
    const params = { projectId };
    
    // Build safe UPDATE statement
    Object.entries(updates).forEach(([key, value]) => {
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = @${key}`);
        params[key] = key === 'settings' ? JSON.stringify(value) : value;
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    
    const table = orgId ? 'org_projects' : (teamId ? 'teams' : 'projects');
    const sql = `UPDATE ${table} SET ${updateFields.join(', ')} WHERE id = @projectId`;
    
    if (orgId) {
      return multiDb.org(orgId).execute(sql, params);
    } else if (teamId) {
      return multiDb.teams.execute(sql, params);
    } else {
      return multiDb.user(userId).execute(sql, params);
    }
  },

  /**
   * Delete project
   */
  async delete(projectId, userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!projectId || !userId) {
      throw new Error('Invalid projectId or userId');
    }
    
    const table = orgId ? 'org_projects' : (teamId ? 'teams' : 'projects');
    const sql = `DELETE FROM ${table} WHERE id = @projectId`;
    const params = { projectId };
    
    if (orgId) {
      return multiDb.org(orgId).execute(sql, params);
    } else if (teamId) {
      return multiDb.teams.execute(sql, params);
    } else {
      return multiDb.user(userId).execute(sql, params);
    }
  },

  // Validation helpers - NEVER trust user input
  validateOrderBy(orderBy) {
    const allowed = ['created_at', 'updated_at', 'name', 'due_date', 'priority', 'status'];
    return allowed.includes(orderBy) ? orderBy : 'created_at';
  },

  validateDirection(direction) {
    return direction?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  },

  validateLimit(limit) {
    const num = parseInt(limit);
    return (Number.isInteger(num) && num > 0 && num <= 1000) ? num : 50;
  }
};