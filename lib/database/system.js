import { dbManager } from './tada-db.js';

/**
 * System database operations
 * Users, organizations, support tickets, system config
 * Parameterized queries for safety
 */

export const systemDb = {
  // User operations
  users: {
    async create(userData) {
      const { id, name, email, passwordHash, role = 'user' } = userData;
      
      if (!id || !name || !email || !passwordHash) {
        throw new Error('Missing required user fields');
      }
      
      const sql = `
        INSERT INTO users (id, name, email, password_hash, role, created_at) 
        VALUES (@id, @name, @email, @passwordHash, @role, CURRENT_TIMESTAMP)
      `;
      
      const params = { id, name, email, passwordHash, role };
      return dbManager.system.execute(sql, params);
    },

    async findByEmail(email) {
      if (!email || typeof email !== 'string') {
        throw new Error('Invalid email');
      }
      
      const sql = 'SELECT * FROM users WHERE email = @email LIMIT 1';
      return dbManager.system.queryOne(sql, { email });
    },

    async findById(id) {
      if (!id || typeof id !== 'string') {
        throw new Error('Invalid user ID');
      }
      
      const sql = 'SELECT * FROM users WHERE id = @id LIMIT 1';
      return dbManager.system.queryOne(sql, { id });
    },

    async getAll(options = {}) {
      const { limit = 100, role } = options;
      
      let sql = 'SELECT id, name, email, role, is_active, created_at FROM users WHERE 1=1';
      const params = {};
      
      if (role) {
        sql += ' AND role = @role';
        params.role = role;
      }
      
      sql += ' ORDER BY created_at DESC LIMIT @limit';
      params.limit = this.validateLimit(limit);
      
      return dbManager.system.query(sql, params);
    },

    async update(id, updates) {
      if (!id) {
        throw new Error('Invalid user ID');
      }
      
      const allowedFields = ['name', 'email', 'role', 'is_active', 'timezone'];
      const updateFields = [];
      const params = { id };
      
      Object.entries(updates).forEach(([key, value]) => {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = @${key}`);
          params[key] = value;
        }
      });
      
      if (updateFields.length === 0) {
        throw new Error('No valid fields to update');
      }
      
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = @id`;
      
      return dbManager.system.execute(sql, params);
    }
  },

  // Organization operations
  orgs: {
    async create(orgData) {
      const { id, name, email, slug, tier = 'free', maxTeams = 3, maxUsersPerTeam = 10 } = orgData;
      
      if (!id || !name || !email || !slug) {
        throw new Error('Missing required organization fields');
      }
      
      const sql = `
        INSERT INTO organizations (id, name, email, slug, tier, max_teams, max_users_per_team, created_at)
        VALUES (@id, @name, @email, @slug, @tier, @maxTeams, @maxUsersPerTeam, CURRENT_TIMESTAMP)
      `;
      
      const params = { id, name, email, slug, tier, maxTeams, maxUsersPerTeam };
      return dbManager.system.execute(sql, params);
    },

    async findBySlug(slug) {
      if (!slug) {
        throw new Error('Invalid slug');
      }
      
      const sql = 'SELECT * FROM organizations WHERE slug = @slug LIMIT 1';
      return dbManager.system.queryOne(sql, { slug });
    },

    async findById(id) {
      if (!id) {
        throw new Error('Invalid org ID');
      }
      
      const sql = 'SELECT * FROM organizations WHERE id = @id LIMIT 1';
      return dbManager.system.queryOne(sql, { id });
    },

    async addMember(orgId, userId, role = 'member') {
      if (!orgId || !userId) {
        throw new Error('Invalid orgId or userId');
      }
      
      const sql = `
        INSERT INTO organization_members (id, org_id, user_id, role, joined_at)
        VALUES (@id, @orgId, @userId, @role, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        id: require('uuidv7').uuidv7(),
        orgId,
        userId,
        role
      };
      
      return dbManager.system.execute(sql, params);
    },

    async getMembers(orgId) {
      if (!orgId) {
        throw new Error('Invalid org ID');
      }
      
      const sql = `
        SELECT om.*, u.name, u.email 
        FROM organization_members om
        JOIN users u ON om.user_id = u.id
        WHERE om.org_id = @orgId
        ORDER BY om.joined_at DESC
      `;
      
      return dbManager.system.query(sql, { orgId });
    }
  },

  // System configuration
  config: {
    async get(key) {
      if (!key) {
        throw new Error('Invalid config key');
      }
      
      const sql = 'SELECT value FROM system_config WHERE key = @key LIMIT 1';
      const result = dbManager.system.queryOne(sql, { key });
      
      if (!result) return null;
      
      try {
        return JSON.parse(result.value);
      } catch {
        return result.value;
      }
    },

    async set(key, value, description = '') {
      if (!key) {
        throw new Error('Invalid config key');
      }
      
      const sql = `
        INSERT OR REPLACE INTO system_config (key, value, description, updated_at)
        VALUES (@key, @value, @description, CURRENT_TIMESTAMP)
      `;
      
      const params = {
        key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value),
        description
      };
      
      return dbManager.system.execute(sql, params);
    },

    async getAll() {
      const sql = 'SELECT key, value, description, updated_at FROM system_config ORDER BY key';
      const results = dbManager.system.query(sql);
      
      // Parse JSON values
      return results.map(row => ({
        ...row,
        value: this.parseValue(row.value)
      }));
    },

    parseValue(value) {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
  },

  // Support system
  support: {
    async createTicket(ticketData) {
      const { id, userId, subject, description, priority = 'medium', category = 'general' } = ticketData;
      
      if (!id || !userId || !subject || !description) {
        throw new Error('Missing required ticket fields');
      }
      
      const sql = `
        INSERT INTO support_tickets (id, user_id, subject, description, priority, category, created_at)
        VALUES (@id, @userId, @subject, @description, @priority, @category, CURRENT_TIMESTAMP)
      `;
      
      const params = { id, userId, subject, description, priority, category };
      return dbManager.system.execute(sql, params);
    },

    async getTickets(options = {}) {
      const { status, assignedTo, limit = 50 } = options;
      
      let sql = 'SELECT * FROM support_tickets WHERE 1=1';
      const params = {};
      
      if (status) {
        sql += ' AND status = @status';
        params.status = status;
      }
      
      if (assignedTo) {
        sql += ' AND assigned_admin_id = @assignedTo';
        params.assignedTo = assignedTo;
      }
      
      sql += ' ORDER BY created_at DESC LIMIT @limit';
      params.limit = this.validateLimit(limit);
      
      return dbManager.system.query(sql, params);
    },

    async addReply(replyData) {
      const { id, ticketId, userId, content, isAdminReply = false, isInternal = false } = replyData;
      
      if (!id || !ticketId || !userId || !content) {
        throw new Error('Missing required reply fields');
      }
      
      const sql = `
        INSERT INTO support_replies (id, ticket_id, user_id, content, is_admin_reply, is_internal, created_at)
        VALUES (@id, @ticketId, @userId, @content, @isAdminReply, @isInternal, CURRENT_TIMESTAMP)
      `;
      
      const params = { id, ticketId, userId, content, isAdminReply, isInternal };
      return dbManager.system.execute(sql, params);
    }
  },

  // Validation helpers
  validateLimit(limit) {
    const num = parseInt(limit);
    return (Number.isInteger(num) && num > 0 && num <= 1000) ? num : 50;
  }
};