import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * SQLite Database Abstraction Layer for Tada Todo App
 * Provides secure, parameterized access to prevent SQL injection
 * @fileoverview Simple database interface - no ORM, just secure SQL
 */

let db = null;

/**
 * Convert JavaScript boolean to SQLite integer
 * @param {boolean|null|undefined} value 
 * @returns {number|null}
 */
function boolToInt(value) {
  if (value === null || value === undefined) return null;
  return value ? 1 : 0;
}

/**
 * Get or create database connection
 * @returns {Database} SQLite database instance
 */
function getDatabase() {
  if (!db) {
    const dbPath = path.join(process.cwd(), 'tada.db');
    db = new Database(dbPath);
    
    // Enable WAL mode for better concurrency
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
    db.pragma('cache_size = 10000');
    db.pragma('foreign_keys = ON');
    
    // Initialize schema
    initializeSchema();
    
    // Add Phase 1 enhancements
    initializePhase1Schema();
    
    console.log('✅ Tada database initialized');
  }
  return db;
}

/**
 * Initialize database schema
 */
function initializeSchema() {
  const schema = `
    -- Users table (minimal for todo app)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Projects table
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#3b82f6',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Categories table
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6b7280',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Todos table with rich JSON content support
    CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      parent_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      content TEXT, -- Rich JSON content
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      position INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Todo dependencies table
    CREATE TABLE IF NOT EXISTS todo_dependencies (
      id TEXT PRIMARY KEY,
      todo_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      depends_on_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(todo_id, depends_on_id)
    );

    -- Create indexes for performance (use IF NOT EXISTS to avoid conflicts with Phase 2 migrations)
    CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos(user_id);
    CREATE INDEX IF NOT EXISTS idx_todos_project_id ON todos(project_id);
    CREATE INDEX IF NOT EXISTS idx_todos_status ON todos(status);
    CREATE INDEX IF NOT EXISTS idx_todos_parent_id ON todos(parent_id);
    -- Skip projects and categories indexes as they'll be handled by Phase 2 migration
  `;

  db.exec(schema);
}

/**
 * Phase 1 schema enhancements for time tracking
 */
function initializePhase1Schema() {
  // Check if we've already added Phase 1 columns
  const columns = db.prepare("PRAGMA table_info(users)").all();
  const hasHourlyRate = columns.some(col => col.name === 'hourly_rate');
  
  if (hasHourlyRate) {
    // Check if Phase 2 is needed
    initializePhase2Schema();
    return; // Already enhanced
  }

  const phase1Schema = `
    -- Add time tracking columns to users table
    ALTER TABLE users ADD COLUMN hourly_rate DECIMAL(10,2) DEFAULT 0.00;
    ALTER TABLE users ADD COLUMN timezone TEXT DEFAULT 'UTC';
    ALTER TABLE users ADD COLUMN preferences TEXT DEFAULT '{}';

    -- Add time tracking columns to todos table  
    ALTER TABLE todos ADD COLUMN estimated_hours DECIMAL(10,2);
    ALTER TABLE todos ADD COLUMN hourly_rate DECIMAL(10,2);
    ALTER TABLE todos ADD COLUMN track_time BOOLEAN DEFAULT FALSE;
    ALTER TABLE todos ADD COLUMN tags TEXT DEFAULT '[]';

    -- Create time sessions table
    CREATE TABLE IF NOT EXISTS time_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      duration INTEGER, -- in seconds, calculated
      hourly_rate DECIMAL(10,2),
      billable BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Create running timers table (one per user)
    CREATE TABLE IF NOT EXISTS running_timers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      hourly_rate DECIMAL(10,2),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id) -- one timer per user
    );

    -- Create files table for attachments
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Create task dependencies table
    CREATE TABLE IF NOT EXISTS task_dependencies (
      id TEXT PRIMARY KEY,
      blocking_task_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      blocked_task_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_by TEXT NOT NULL REFERENCES users(id),
      UNIQUE(blocking_task_id, blocked_task_id)
    );

    -- Create project phases table
    CREATE TABLE IF NOT EXISTS project_phases (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
      start_date DATETIME,
      end_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      position INTEGER DEFAULT 0
    );

    -- Add indexes for performance
    CREATE INDEX IF NOT EXISTS idx_time_sessions_user_id ON time_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_time_sessions_todo_id ON time_sessions(todo_id);
    CREATE INDEX IF NOT EXISTS idx_time_sessions_start_time ON time_sessions(start_time);
    CREATE INDEX IF NOT EXISTS idx_running_timers_user_id ON running_timers(user_id);
    CREATE INDEX IF NOT EXISTS idx_files_todo_id ON files(todo_id);
    CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON files(uploaded_by);
    CREATE INDEX IF NOT EXISTS idx_task_dependencies_blocking ON task_dependencies(blocking_task_id);
    CREATE INDEX IF NOT EXISTS idx_task_dependencies_blocked ON task_dependencies(blocked_task_id);
    CREATE INDEX IF NOT EXISTS idx_project_phases_project_id ON project_phases(project_id);
    CREATE INDEX IF NOT EXISTS idx_project_phases_status ON project_phases(status);
  `;

  try {
    db.exec(phase1Schema);
    console.log('✅ Phase 1 database enhancements applied');
    // Apply Phase 2 after Phase 1
    initializePhase2Schema();
  } catch (error) {
    console.error('⚠️ Phase 1 schema error (might be already applied):', error.message);
  }
}

/**
 * Phase 2 schema enhancements for team collaboration
 */
function initializePhase2Schema() {
  // Check if we've already added Phase 2 tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const hasTeams = tables.some(table => table.name === 'teams');
  
  if (hasTeams) {
    // Apply Phase 3 after Phase 2 if teams already exist
    initializePhase3Schema();
    return; // Already enhanced
  }

  const phase2Schema = `
    -- Teams table
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT UNIQUE NOT NULL, -- URL-friendly identifier
      avatar_url TEXT,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Team memberships table
    CREATE TABLE IF NOT EXISTS team_memberships (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
      permissions TEXT DEFAULT '[]', -- JSON array of specific permissions
      invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      invited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      joined_at DATETIME,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, user_id)
    );

    -- Team invitations table (for pending invites)
    CREATE TABLE IF NOT EXISTS team_invitations (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      permissions TEXT DEFAULT '[]',
      invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE, -- invitation token
      expires_at DATETIME NOT NULL,
      accepted_at DATETIME,
      rejected_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, email)
    );

    -- Projects table (enhanced from basic projects)
    CREATE TABLE IF NOT EXISTS projects_new (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES projects(id) ON DELETE CASCADE, -- sub-projects
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT, -- URL-friendly identifier (unique within team/user)
      color TEXT DEFAULT '#3b82f6',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Lists table (collections of tasks)
    CREATE TABLE IF NOT EXISTS lists (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES lists(id) ON DELETE CASCADE, -- sub-lists
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#6b7280',
      position INTEGER DEFAULT 0,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Resource permissions table (granular access control)
    CREATE TABLE IF NOT EXISTS resource_permissions (
      id TEXT PRIMARY KEY,
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file')),
      resource_id TEXT NOT NULL,
      grantee_type TEXT NOT NULL CHECK (grantee_type IN ('user', 'team', 'role')),
      grantee_id TEXT NOT NULL, -- user_id, team_id, or role name
      permission_type TEXT NOT NULL CHECK (permission_type IN ('read', 'write', 'delete', 'admin', 'share')),
      granted_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      UNIQUE(resource_type, resource_id, grantee_type, grantee_id, permission_type)
    );

    -- Activity log table (for notifications and feeds)
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'completed', etc.
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file', 'team', 'timer')),
      resource_id TEXT NOT NULL,
      target_type TEXT CHECK (target_type IN ('project', 'list', 'todo', 'file', 'team', 'user')),
      target_id TEXT,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      metadata TEXT DEFAULT '{}', -- JSON metadata about the action
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Notifications table
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id TEXT REFERENCES activities(id) ON DELETE CASCADE,
      type TEXT NOT NULL, -- 'mention', 'assignment', 'due_date', 'team_invite', etc.
      title TEXT NOT NULL,
      message TEXT,
      read_at DATETIME,
      action_url TEXT, -- deep link to relevant resource
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Channels table (for team chat)
    CREATE TABLE IF NOT EXISTS channels (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'voice', 'announcement', 'private')),
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE SET NULL,
      position INTEGER DEFAULT 0,
      archived BOOLEAN DEFAULT FALSE,
      settings TEXT DEFAULT '{}', -- JSON settings for permissions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, name)
    );

    -- Messages table (for chat)
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'image', 'system', 'reaction')),
      parent_id TEXT REFERENCES messages(id) ON DELETE CASCADE, -- for threads
      edited_at DATETIME,
      deleted_at DATETIME,
      metadata TEXT DEFAULT '{}', -- JSON for file info, reactions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Message reactions table
    CREATE TABLE IF NOT EXISTS message_reactions (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(message_id, user_id, emoji)
    );

    -- Channel members table (for private channels)
    CREATE TABLE IF NOT EXISTS channel_members (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(channel_id, user_id)
    );

    -- Cloud clipboard table
    CREATE TABLE IF NOT EXISTS clipboard_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT,
      content TEXT NOT NULL,
      content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'url', 'code', 'snippet')),
      tags TEXT DEFAULT '[]', -- JSON array of tags
      is_favorite BOOLEAN DEFAULT FALSE,
      usage_count INTEGER DEFAULT 0,
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Webhooks table (for automation)
    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      secret TEXT, -- for webhook signature verification
      events TEXT NOT NULL DEFAULT '[]', -- JSON array of event types
      filters TEXT DEFAULT '{}', -- JSON filters for events
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'failed')),
      last_triggered_at DATETIME,
      failure_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Migrate data from old projects table if it exists
    INSERT OR IGNORE INTO projects_new (id, owner_user_id, name, description, color, created_at, updated_at)
    SELECT id, user_id, name, description, color, created_at, updated_at 
    FROM projects WHERE EXISTS (SELECT name FROM sqlite_master WHERE type='table' AND name='projects');
    
    -- Drop old projects table and rename new one
    DROP TABLE IF EXISTS projects;
    ALTER TABLE projects_new RENAME TO projects;

    -- Update existing tables to support team ownership (use IF NOT EXISTS pattern)
    ALTER TABLE todos ADD COLUMN team_id TEXT REFERENCES teams(id) ON DELETE CASCADE;
    ALTER TABLE files ADD COLUMN team_id TEXT REFERENCES teams(id) ON DELETE CASCADE;


    -- Add indexes for performance
    CREATE INDEX IF NOT EXISTS idx_teams_owner ON teams(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_teams_slug ON teams(slug);
    CREATE INDEX IF NOT EXISTS idx_team_memberships_team ON team_memberships(team_id);
    CREATE INDEX IF NOT EXISTS idx_team_memberships_user ON team_memberships(user_id);
    CREATE INDEX IF NOT EXISTS idx_team_invitations_team ON team_invitations(team_id);
    CREATE INDEX IF NOT EXISTS idx_team_invitations_token ON team_invitations(token);
    CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
    CREATE INDEX IF NOT EXISTS idx_projects_parent ON projects(parent_id);
    CREATE INDEX IF NOT EXISTS idx_lists_owner ON lists(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_lists_team ON lists(team_id);
    CREATE INDEX IF NOT EXISTS idx_lists_project ON lists(project_id);
    CREATE INDEX IF NOT EXISTS idx_resource_permissions_resource ON resource_permissions(resource_type, resource_id);
    CREATE INDEX IF NOT EXISTS idx_resource_permissions_grantee ON resource_permissions(grantee_type, grantee_id);
    CREATE INDEX IF NOT EXISTS idx_activities_actor ON activities(actor_user_id);
    CREATE INDEX IF NOT EXISTS idx_activities_resource ON activities(resource_type, resource_id);
    CREATE INDEX IF NOT EXISTS idx_activities_team ON activities(team_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read_at);
    CREATE INDEX IF NOT EXISTS idx_webhooks_owner ON webhooks(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_webhooks_team ON webhooks(team_id);
    CREATE INDEX IF NOT EXISTS idx_channels_team ON channels(team_id);
    CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel_id);
    CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
    CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON message_reactions(message_id);
    CREATE INDEX IF NOT EXISTS idx_channel_members_channel ON channel_members(channel_id);
    CREATE INDEX IF NOT EXISTS idx_channel_members_user ON channel_members(user_id);
  `;

  try {
    // Execute schema in parts to handle ALTER TABLE errors gracefully
    const schemaParts = phase2Schema.split('-- Update existing tables to support team ownership');
    
    // Execute main schema
    db.exec(schemaParts[0]);
    
    // Handle ALTER TABLE additions with error handling
    if (schemaParts[1]) {
      const alterStatements = schemaParts[1].split(';').filter(s => s.trim());
      for (const statement of alterStatements) {
        if (statement.trim() && statement.includes('ALTER TABLE')) {
          try {
            db.exec(statement + ';');
          } catch (alterError) {
            // Column might already exist - that's okay
            if (!alterError.message.includes('duplicate column name')) {
              console.error('ALTER TABLE error:', alterError.message);
            }
          }
        } else if (statement.trim()) {
          db.exec(statement + ';');
        }
      }
    }
    
    console.log('✅ Phase 2 database enhancements applied');
  } catch (error) {
    console.error('⚠️ Phase 2 schema error (might be already applied):', error.message);
  }
  
  // Apply Phase 3 after Phase 2
  initializePhase3Schema();
}

/**
 * Phase 3 schema enhancements for SWOT analysis
 */
function initializePhase3Schema() {
  // Check if we've already added Phase 3 tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const hasSwot = tables.some(table => table.name === 'swot_analysis');
  
  if (hasSwot) {
    return; // Already enhanced
  }

  const phase3Schema = `
    -- SWOT Analysis table
    CREATE TABLE IF NOT EXISTS swot_analysis (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('strength', 'weakness', 'opportunity', 'threat')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      details TEXT, -- Additional details/context
      impact_level TEXT DEFAULT 'medium' CHECK (impact_level IN ('low', 'medium', 'high')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
      ai_generated BOOLEAN DEFAULT FALSE,
      source TEXT DEFAULT 'manual', -- manual, ai_estimation, import, etc.
      metadata TEXT DEFAULT '{}', -- JSON for additional context
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Add indexes for SWOT analysis performance
    CREATE INDEX IF NOT EXISTS idx_swot_user_id ON swot_analysis(user_id);
    CREATE INDEX IF NOT EXISTS idx_swot_project_id ON swot_analysis(project_id);
    CREATE INDEX IF NOT EXISTS idx_swot_todo_id ON swot_analysis(todo_id);
    CREATE INDEX IF NOT EXISTS idx_swot_team_id ON swot_analysis(team_id);
    CREATE INDEX IF NOT EXISTS idx_swot_category ON swot_analysis(category);
    CREATE INDEX IF NOT EXISTS idx_swot_status ON swot_analysis(status);
  `;

  try {
    db.exec(phase3Schema);
    console.log('✅ Phase 3 database enhancements applied (SWOT Analysis)');
  } catch (error) {
    console.error('⚠️ Phase 3 schema error (might be already applied):', error.message);
  }
}

/**
 * Database interface with parameterized queries
 */
export const database = {
  /**
   * Execute a SELECT query
   * @param {string} query - SQL query with placeholders
   * @param {Object} params - Parameters object
   * @returns {Array} Query results
   */
  select(query, params = {}) {
    const db = getDatabase();
    try {
      const stmt = db.prepare(query);
      return stmt.all(params);
    } catch (error) {
      console.error('Database SELECT error:', error);
      throw new Error('Database query failed');
    }
  },

  /**
   * Execute a SELECT query returning single row
   * @param {string} query - SQL query with placeholders  
   * @param {Object} params - Parameters object
   * @returns {Object|null} Single row or null
   */
  selectOne(query, params = {}) {
    const db = getDatabase();
    try {
      const stmt = db.prepare(query);
      return stmt.get(params);
    } catch (error) {
      console.error('Database SELECT ONE error:', error);
      throw new Error('Database query failed');
    }
  },

  /**
   * Execute an INSERT query
   * @param {string} query - SQL query with placeholders
   * @param {Object} params - Parameters object
   * @returns {Object} Insert result with lastInsertRowid
   */
  insert(query, params = {}) {
    const db = getDatabase();
    try {
      const stmt = db.prepare(query);
      return stmt.run(params);
    } catch (error) {
      console.error('Database INSERT error:', error);
      throw new Error('Database insert failed');
    }
  },

  /**
   * Execute an UPDATE query
   * @param {string} query - SQL query with placeholders
   * @param {Object} params - Parameters object
   * @returns {Object} Update result with changes count
   */
  update(query, params = {}) {
    const db = getDatabase();
    try {
      const stmt = db.prepare(query);
      return stmt.run(params);
    } catch (error) {
      console.error('Database UPDATE error:', error);
      throw new Error('Database update failed');
    }
  },

  /**
   * Execute a DELETE query
   * @param {string} query - SQL query with placeholders
   * @param {Object} params - Parameters object
   * @returns {Object} Delete result with changes count
   */
  delete(query, params = {}) {
    const db = getDatabase();
    try {
      const stmt = db.prepare(query);
      return stmt.run(params);
    } catch (error) {
      console.error('Database DELETE error:', error);
      throw new Error('Database delete failed');
    }
  },

  /**
   * Execute multiple queries in a transaction
   * @param {Function} callback - Callback function with queries
   * @returns {any} Transaction result
   */
  transaction(callback) {
    const db = getDatabase();
    const transaction = db.transaction(callback);
    try {
      return transaction();
    } catch (error) {
      console.error('Database TRANSACTION error:', error);
      throw new Error('Database transaction failed');
    }
  }
};

// User-specific database operations
export const userDb = {
  /**
   * Create a new user
   * @param {Object} user - User data
   * @returns {string} User ID
   */
  create({ id, name, email, passwordHash, role = 'user' }) {
    return database.insert(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES (@id, @name, @email, @passwordHash, @role)',
      { id, name, email, passwordHash, role }
    );
  },

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Object|null} User object
   */
  findByEmail(email) {
    return database.selectOne(
      'SELECT * FROM users WHERE email = @email',
      { email }
    );
  },

  /**
   * Find user by ID
   * @param {string} id - User ID
   * @returns {Object|null} User object
   */
  findById(id) {
    return database.selectOne(
      'SELECT * FROM users WHERE id = @id',
      { id }
    );
  },

  /**
   * Get all users (admin only)
   * @returns {Array} Users list
   */
  getAll() {
    return database.select('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
  }
};

// Todo-specific database operations
export const todoDb = {
  /**
   * Create a new todo
   * @param {Object} todo - Todo data
   * @returns {string} Todo ID
   */
  create({ id, userId, projectId, categoryId, parentId, listId, title, description, content, status = 'pending', priority = 'medium', dueDate }) {
    return database.insert(
      `INSERT INTO todos (id, user_id, project_id, category_id, parent_id, list_id, title, description, content, status, priority, due_date)
       VALUES (@id, @userId, @projectId, @categoryId, @parentId, @listId, @title, @description, @content, @status, @priority, @dueDate)`,
      { id, userId, projectId, categoryId, parentId, listId, title, description, content, status, priority, dueDate }
    );
  },

  /**
   * Get todos for a user
   * @param {string} userId - User ID
   * @param {Object} filters - Optional filters
   * @returns {Array} Todos list
   */
  getByUser(userId, filters = {}) {
    let query = 'SELECT * FROM todos WHERE user_id = @userId';
    const params = { userId };

    if (filters.projectId) {
      query += ' AND project_id = @projectId';
      params.projectId = filters.projectId;
    }

    if (filters.status) {
      query += ' AND status = @status';
      params.status = filters.status;
    }

    query += ' ORDER BY position ASC, created_at DESC';

    return database.select(query, params);
  }
};

// Time tracking database operations
export const timeDb = {
  /**
   * Start a new timer
   * @param {Object} timer - Timer data
   * @returns {string} Timer ID
   */
  startTimer({ id, userId, todoId, projectId, description, hourlyRate }) {
    return database.insert(
      `INSERT INTO running_timers (id, user_id, todo_id, project_id, description, start_time, hourly_rate)
       VALUES (@id, @userId, @todoId, @projectId, @description, CURRENT_TIMESTAMP, @hourlyRate)`,
      { id, userId, todoId, projectId, description, hourlyRate }
    );
  },

  /**
   * Stop a timer and create time session
   * @param {string} userId - User ID
   * @param {string} sessionId - Session ID for the created session
   * @returns {Object} Session data
   */
  stopTimer(userId, sessionId) {
    return database.transaction(() => {
      // Get running timer
      const timer = database.selectOne(
        'SELECT * FROM running_timers WHERE user_id = @userId',
        { userId }
      );

      if (!timer) {
        throw new Error('No running timer found');
      }

      // Calculate duration
      const endTime = new Date();
      const startTime = new Date(timer.start_time);
      const duration = Math.floor((endTime - startTime) / 1000); // seconds

      // Create time session
      database.insert(
        `INSERT INTO time_sessions (id, user_id, todo_id, project_id, description, start_time, end_time, duration, hourly_rate, billable)
         VALUES (@id, @userId, @todoId, @projectId, @description, @startTime, @endTime, @duration, @hourlyRate, @billable)`,
        {
          id: sessionId,
          userId: timer.user_id,
          todoId: timer.todo_id,
          projectId: timer.project_id,
          description: timer.description,
          startTime: timer.start_time,
          endTime: endTime.toISOString(),
          duration,
          hourlyRate: timer.hourly_rate,
          billable: boolToInt(true)
        }
      );

      // Delete running timer
      database.delete('DELETE FROM running_timers WHERE user_id = @userId', { userId });

      return { duration, hourlyRate: timer.hourly_rate };
    });
  },

  /**
   * Get running timer for user
   * @param {string} userId - User ID
   * @returns {Object|null} Running timer
   */
  getRunningTimer(userId) {
    return database.selectOne(
      'SELECT * FROM running_timers WHERE user_id = @userId',
      { userId }
    );
  },

  /**
   * Get time sessions for user
   * @param {string} userId - User ID
   * @param {Object} filters - Optional filters
   * @returns {Array} Time sessions
   */
  getSessions(userId, filters = {}) {
    let query = 'SELECT * FROM time_sessions WHERE user_id = @userId';
    const params = { userId };

    if (filters.todoId) {
      query += ' AND todo_id = @todoId';
      params.todoId = filters.todoId;
    }

    if (filters.startDate) {
      query += ' AND start_time >= @startDate';
      params.startDate = filters.startDate;
    }

    query += ' ORDER BY start_time DESC';

    return database.select(query, params);
  }
};

// File management database operations
export const fileDb = {
  /**
   * Create file record
   * @param {Object} file - File data
   * @returns {string} File ID
   */
  create({ id, filename, originalFilename, mimeType, fileSize, filePath, uploadedBy, todoId, projectId }) {
    return database.insert(
      `INSERT INTO files (id, filename, original_filename, mime_type, file_size, file_path, uploaded_by, todo_id, project_id)
       VALUES (@id, @filename, @originalFilename, @mimeType, @fileSize, @filePath, @uploadedBy, @todoId, @projectId)`,
      { id, filename, originalFilename, mimeType, fileSize, filePath, uploadedBy, todoId, projectId }
    );
  },

  /**
   * Get files for todo
   * @param {string} todoId - Todo ID
   * @returns {Array} Files list
   */
  getByTodo(todoId) {
    return database.select(
      'SELECT * FROM files WHERE todo_id = @todoId ORDER BY created_at DESC',
      { todoId }
    );
  },

  /**
   * Get files for project
   * @param {string} projectId - Project ID
   * @returns {Array} Files list
   */
  getByProject(projectId) {
    return database.select(
      'SELECT * FROM files WHERE project_id = @projectId ORDER BY created_at DESC',
      { projectId }
    );
  },

  /**
   * Get file by ID
   * @param {string} id - File ID
   * @returns {Object|null} File record
   */
  getById(id) {
    return database.selectOne(
      'SELECT * FROM files WHERE id = @id',
      { id }
    );
  },

  /**
   * Delete file
   * @param {string} id - File ID
   * @returns {Object} Delete result
   */
  delete(id) {
    return database.delete(
      'DELETE FROM files WHERE id = @id',
      { id }
    );
  }
};

// Team database operations
export const teamDb = {
  /**
   * Create a new team
   */
  create({ id, name, description, slug, ownerUserId, settings = {} }) {
    return database.insert(
      `INSERT INTO teams (id, name, description, slug, owner_user_id, settings)
       VALUES (@id, @name, @description, @slug, @ownerUserId, @settings)`,
      { id, name, description, slug, ownerUserId, settings: JSON.stringify(settings) }
    );
  },

  /**
   * Get teams for a user (owned + member of)
   */
  getForUser(userId) {
    return database.select(
      `SELECT DISTINCT t.*, tm.role as member_role, tm.status as member_status
       FROM teams t
       LEFT JOIN team_memberships tm ON t.id = tm.team_id
       WHERE t.owner_user_id = @userId OR tm.user_id = @userId
       ORDER BY t.created_at DESC`,
      { userId }
    );
  },

  /**
   * Get team by slug
   */
  getBySlug(slug) {
    return database.selectOne(
      'SELECT * FROM teams WHERE slug = @slug',
      { slug }
    );
  },

  /**
   * Add team member
   */
  addMember({ id, teamId, userId, role = 'member', invitedBy }) {
    return database.insert(
      `INSERT INTO team_memberships (id, team_id, user_id, role, invited_by, status, joined_at)
       VALUES (@id, @teamId, @userId, @role, @invitedBy, 'active', CURRENT_TIMESTAMP)`,
      { id, teamId, userId, role, invitedBy }
    );
  },

  /**
   * Get team members
   */
  getMembers(teamId) {
    return database.select(
      `SELECT tm.*, u.name, u.email, u.role as user_role
       FROM team_memberships tm
       JOIN users u ON tm.user_id = u.id
       WHERE tm.team_id = @teamId AND tm.status = 'active'
       ORDER BY tm.role, u.name`,
      { teamId }
    );
  }
};

// Project database operations  
export const projectDb = {
  /**
   * Create a new project
   */
  create({ id, ownerUserId, teamId, parentId, name, description, slug, color, status = 'active', priority = 'medium', dueDate }) {
    return database.insert(
      `INSERT INTO projects (id, owner_user_id, team_id, parent_id, name, description, slug, color, status, priority, due_date)
       VALUES (@id, @ownerUserId, @teamId, @parentId, @name, @description, @slug, @color, @status, @priority, @dueDate)`,
      { id, ownerUserId, teamId, parentId, name, description, slug, color, status, priority, dueDate }
    );
  },

  /**
   * Get projects for user/team with filtering and sorting
   */
  getForUser(userId, teamId = null, options = {}) {
    let query = 'SELECT * FROM projects WHERE owner_user_id = @userId';
    const params = { userId };
    
    if (teamId) {
      query += ' AND team_id = @teamId';
      params.teamId = teamId;
    }
    
    if (options.status) {
      query += ' AND status = @status';
      params.status = options.status;
    }
    
    // Handle sorting
    const orderBy = options.orderBy || 'created_at';
    const direction = (options.direction || 'desc').toUpperCase();
    query += ` ORDER BY ${orderBy} ${direction}`;
    
    // Handle limit
    if (options.limit) {
      query += ' LIMIT @limit';
      params.limit = options.limit;
    }
    
    return database.select(query, params);
  }
};

// List database operations
export const listDb = {
  /**
   * Create a new list
   */
  create({ id, ownerUserId, teamId, projectId, parentId, name, description, color, position }) {
    return database.insert(
      `INSERT INTO lists (id, owner_user_id, team_id, project_id, parent_id, name, description, color, position)
       VALUES (@id, @ownerUserId, @teamId, @projectId, @parentId, @name, @description, @color, @position)`,
      { id, ownerUserId, teamId, projectId, parentId, name, description, color, position }
    );
  },

  /**
   * Get lists for project
   */
  getByProject(projectId) {
    return database.select(
      'SELECT * FROM lists WHERE project_id = @projectId ORDER BY position ASC, created_at DESC',
      { projectId }
    );
  }
};

// Activity logging
export const activityDb = {
  /**
   * Log an activity
   */
  create({ id, actorUserId, actionType, resourceType, resourceId, targetType, targetId, teamId, metadata = {} }) {
    return database.insert(
      `INSERT INTO activities (id, actor_user_id, action_type, resource_type, resource_id, target_type, target_id, team_id, metadata)
       VALUES (@id, @actorUserId, @actionType, @resourceType, @resourceId, @targetType, @targetId, @teamId, @metadata)`,
      { id, actorUserId, actionType, resourceType, resourceId, targetType, targetId, teamId, metadata: JSON.stringify(metadata) }
    );
  },

  /**
   * Get activities for team/user
   */
  getForTeam(teamId, limit = 50) {
    return database.select(
      `SELECT a.*, u.name as actor_name
       FROM activities a
       JOIN users u ON a.actor_user_id = u.id
       WHERE a.team_id = @teamId
       ORDER BY a.created_at DESC
       LIMIT @limit`,
      { teamId, limit }
    );
  },

  /**
   * Get activities for user
   */
  getForUser(userId, limit = 50) {
    return database.select(
      `SELECT a.*, u.name as actor_name
       FROM activities a
       JOIN users u ON a.actor_user_id = u.id
       WHERE a.actor_user_id = @userId
       ORDER BY a.created_at DESC
       LIMIT @limit`,
      { userId, limit }
    );
  }
};

// Chat database operations
export const chatDb = {
  /**
   * Create channel
   */
  createChannel({ id, teamId, name, description, type = 'text', createdBy, settings = {} }) {
    return database.insert(
      `INSERT INTO channels (id, team_id, name, description, type, created_by, settings)
       VALUES (@id, @teamId, @name, @description, @type, @createdBy, @settings)`,
      { id, teamId, name, description, type, createdBy, settings: JSON.stringify(settings) }
    );
  },

  /**
   * Get channels for team
   */
  getTeamChannels(teamId) {
    const channels = database.select(
      `SELECT c.*, u.name as created_by_name
       FROM channels c
       JOIN users u ON c.created_by = u.id
       WHERE c.team_id = @teamId AND c.archived = FALSE
       ORDER BY c.position ASC, c.created_at ASC`,
      { teamId }
    );
    
    // Parse JSON settings
    channels.forEach(channel => {
      channel.settings = JSON.parse(channel.settings || '{}');
    });
    
    return channels;
  },

  /**
   * Send message
   */
  sendMessage({ id, channelId, userId, content, messageType = 'text', parentId = null, metadata = {} }) {
    return database.insert(
      `INSERT INTO messages (id, channel_id, user_id, content, message_type, parent_id, metadata)
       VALUES (@id, @channelId, @userId, @content, @messageType, @parentId, @metadata)`,
      { id, channelId, userId, content, messageType, parentId, metadata: JSON.stringify(metadata) }
    );
  },

  /**
   * Get messages for channel
   */
  getChannelMessages(channelId, limit = 50, before = null) {
    let query = `
      SELECT m.*, u.name as user_name, u.email as user_email,
             (SELECT COUNT(*) FROM message_reactions mr WHERE mr.message_id = m.id) as reaction_count
      FROM messages m
      JOIN users u ON m.user_id = u.id
      WHERE m.channel_id = @channelId AND m.deleted_at IS NULL
    `;
    
    const params = { channelId, limit };
    
    if (before) {
      query += ' AND m.created_at < @before';
      params.before = before;
    }
    
    query += ' ORDER BY m.created_at DESC LIMIT @limit';
    
    const messages = database.select(query, params);
    
    // Parse JSON metadata and reverse order (newest first -> oldest first)
    return messages.reverse().map(message => ({
      ...message,
      metadata: JSON.parse(message.metadata || '{}')
    }));
  },

  /**
   * Add reaction to message
   */
  addReaction({ id, messageId, userId, emoji }) {
    return database.insert(
      `INSERT OR IGNORE INTO message_reactions (id, message_id, user_id, emoji)
       VALUES (@id, @messageId, @userId, @emoji)`,
      { id, messageId, userId, emoji }
    );
  },

  /**
   * Remove reaction from message
   */
  removeReaction(messageId, userId, emoji) {
    return database.delete(
      'DELETE FROM message_reactions WHERE message_id = @messageId AND user_id = @userId AND emoji = @emoji',
      { messageId, userId, emoji }
    );
  },

  /**
   * Get message reactions
   */
  getMessageReactions(messageId) {
    return database.select(
      `SELECT mr.*, u.name as user_name
       FROM message_reactions mr
       JOIN users u ON mr.user_id = u.id
       WHERE mr.message_id = @messageId
       ORDER BY mr.created_at ASC`,
      { messageId }
    );
  },

  /**
   * Edit message
   */
  editMessage(messageId, content, userId) {
    return database.update(
      `UPDATE messages 
       SET content = @content, edited_at = CURRENT_TIMESTAMP 
       WHERE id = @messageId AND user_id = @userId`,
      { messageId, content, userId }
    );
  },

  /**
   * Delete message
   */
  deleteMessage(messageId, userId) {
    return database.update(
      `UPDATE messages 
       SET deleted_at = CURRENT_TIMESTAMP 
       WHERE id = @messageId AND user_id = @userId`,
      { messageId, userId }
    );
  }
};

/**
 * Cloud clipboard database operations
 */
export const clipboardDb = {
  /**
   * Get all clipboard items for user
   */
  getUserItems(userId, limit = 50) {
    return database.select(
      `SELECT * FROM clipboard_items 
       WHERE user_id = @userId 
       ORDER BY last_used_at DESC, created_at DESC 
       LIMIT @limit`,
      { userId, limit }
    );
  },

  /**
   * Get clipboard item by ID
   */
  getById(id, userId) {
    return database.selectOne(
      'SELECT * FROM clipboard_items WHERE id = @id AND user_id = @userId',
      { id, userId }
    );
  },

  /**
   * Create new clipboard item
   */
  create({ id, userId, title, content, contentType = 'text', tags = [] }) {
    return database.insert(
      `INSERT INTO clipboard_items (id, user_id, title, content, content_type, tags)
       VALUES (@id, @userId, @title, @content, @contentType, @tags)`,
      { 
        id, 
        userId, 
        title, 
        content, 
        contentType, 
        tags: JSON.stringify(tags) 
      }
    );
  },

  /**
   * Update clipboard item
   */
  update(id, userId, { title, content, contentType, tags, isFavorite }) {
    const updates = [];
    const params = { id, userId };

    if (title !== undefined) {
      updates.push('title = @title');
      params.title = title;
    }
    if (content !== undefined) {
      updates.push('content = @content');
      params.content = content;
    }
    if (contentType !== undefined) {
      updates.push('content_type = @contentType');
      params.contentType = contentType;
    }
    if (tags !== undefined) {
      updates.push('tags = @tags');
      params.tags = JSON.stringify(tags);
    }
    if (isFavorite !== undefined) {
      updates.push('is_favorite = @isFavorite');
      params.isFavorite = isFavorite;
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');

    return database.update(
      `UPDATE clipboard_items SET ${updates.join(', ')} WHERE id = @id AND user_id = @userId`,
      params
    );
  },

  /**
   * Delete clipboard item
   */
  delete(id, userId) {
    return database.delete(
      'DELETE FROM clipboard_items WHERE id = @id AND user_id = @userId',
      { id, userId }
    );
  },

  /**
   * Record usage of clipboard item
   */
  recordUsage(id, userId) {
    return database.update(
      `UPDATE clipboard_items 
       SET usage_count = usage_count + 1, last_used_at = CURRENT_TIMESTAMP 
       WHERE id = @id AND user_id = @userId`,
      { id, userId }
    );
  },

  /**
   * Search clipboard items
   */
  search(userId, query, limit = 20) {
    return database.select(
      `SELECT * FROM clipboard_items 
       WHERE user_id = @userId 
       AND (title LIKE @query OR content LIKE @query OR tags LIKE @query)
       ORDER BY usage_count DESC, last_used_at DESC 
       LIMIT @limit`,
      { userId, query: `%${query}%`, limit }
    );
  },

  /**
   * Get favorite clipboard items
   */
  getFavorites(userId) {
    return database.select(
      `SELECT * FROM clipboard_items 
       WHERE user_id = @userId AND is_favorite = 1
       ORDER BY usage_count DESC, last_used_at DESC`,
      { userId }
    );
  },

  /**
   * Get clipboard items by content type
   */
  getByType(userId, contentType) {
    return database.select(
      `SELECT * FROM clipboard_items 
       WHERE user_id = @userId AND content_type = @contentType
       ORDER BY last_used_at DESC, created_at DESC`,
      { userId, contentType }
    );
  }
};

// SWOT Analysis database operations
export const swotDb = {
  /**
   * Create a SWOT analysis entry
   */
  create({ id, userId, projectId, todoId, teamId, category, title, description, details, impactLevel = 'medium', priority = 'medium', status = 'active', aiGenerated = false, source = 'manual', metadata = '{}' }) {
    return database.insert(
      `INSERT INTO swot_analysis (id, user_id, project_id, todo_id, team_id, category, title, description, details, impact_level, priority, status, ai_generated, source, metadata)
       VALUES (@id, @userId, @projectId, @todoId, @teamId, @category, @title, @description, @details, @impactLevel, @priority, @status, @aiGenerated, @source, @metadata)`,
      { id, userId, projectId, todoId, teamId, category, title, description, details, impactLevel, priority, status, aiGenerated: boolToInt(aiGenerated), source, metadata }
    );
  },

  /**
   * Get SWOT analysis for a project
   */
  getForProject(projectId) {
    return database.select(
      "SELECT * FROM swot_analysis WHERE project_id = @projectId AND status = 'active' ORDER BY category, priority DESC, created_at DESC",
      { projectId }
    );
  },

  /**
   * Get SWOT analysis for a todo/task
   */
  getForTodo(todoId) {
    return database.select(
      "SELECT * FROM swot_analysis WHERE todo_id = @todoId AND status = 'active' ORDER BY category, priority DESC, created_at DESC",
      { todoId }
    );
  },

  /**
   * Get SWOT analysis for a team
   */
  getForTeam(teamId) {
    return database.select(
      "SELECT * FROM swot_analysis WHERE team_id = @teamId AND status = 'active' ORDER BY category, priority DESC, created_at DESC",
      { teamId }
    );
  },

  /**
   * Get SWOT analysis by category
   */
  getByCategory(userId, category, resourceType = null, resourceId = null) {
    let query = "SELECT * FROM swot_analysis WHERE user_id = @userId AND category = @category AND status = 'active'";
    const params = { userId, category };

    if (resourceType === 'project' && resourceId) {
      query += ' AND project_id = @resourceId';
      params.resourceId = resourceId;
    } else if (resourceType === 'todo' && resourceId) {
      query += ' AND todo_id = @resourceId';
      params.resourceId = resourceId;
    } else if (resourceType === 'team' && resourceId) {
      query += ' AND team_id = @resourceId';
      params.resourceId = resourceId;
    }

    query += ' ORDER BY priority DESC, created_at DESC';
    return database.select(query, params);
  },

  /**
   * Update SWOT analysis entry
   */
  update(id, updates) {
    const setClause = Object.keys(updates).map(key => `${key} = @${key}`).join(', ');
    const params = { id, ...updates, updatedAt: new Date().toISOString() };
    
    return database.update(
      `UPDATE swot_analysis SET ${setClause}, updated_at = @updatedAt WHERE id = @id`,
      params
    );
  },

  /**
   * Delete SWOT analysis entry
   */
  delete(id) {
    return database.delete('DELETE FROM swot_analysis WHERE id = @id', { id });
  },

  /**
   * Archive SWOT analysis entry
   */
  archive(id) {
    return this.update(id, { status: 'archived' });
  },

  /**
   * Get user's SWOT analysis summary
   */
  getUserSummary(userId) {
    return database.select(
      `SELECT 
        category,
        COUNT(*) as total,
        AVG(priority) as avg_priority,
        COUNT(CASE WHEN ai_generated = 1 THEN 1 END) as ai_generated_count
       FROM swot_analysis 
       WHERE user_id = @userId AND status = 'active'
       GROUP BY category
       ORDER BY category`,
      { userId }
    );
  },

  /**
   * Bulk insert SWOT analysis from AI estimation
   */
  bulkCreateFromAI(userId, resourceType, resourceId, swotData, source = 'ai_estimation') {
    const results = [];
    const categoryMap = {
      'strength': 'strengths',
      'weakness': 'weaknesses', 
      'opportunity': 'opportunities',
      'threat': 'threats'
    };
    
    Object.keys(categoryMap).forEach(category => {
      const pluralKey = categoryMap[category];
      const items = swotData[pluralKey] || swotData[category] || [];
      items.forEach((item, index) => {
        const id = require('uuidv7').uuidv7();
        const params = {
          id,
          userId,
          projectId: resourceType === 'project' ? resourceId : null,
          todoId: resourceType === 'todo' ? resourceId : null,
          teamId: resourceType === 'team' ? resourceId : null,
          category,
          title: typeof item === 'string' ? item.substring(0, 100) : item.title || 'Untitled',
          description: typeof item === 'string' ? item : item.description || item.details || '',
          details: typeof item === 'object' ? JSON.stringify(item) : null,
          impactLevel: 'medium',
          priority: index === 0 ? 'high' : index === 1 ? 'medium' : 'low', // Higher priority for earlier items
          status: 'active',
          aiGenerated: boolToInt(true),
          source,
          metadata: JSON.stringify({ originalIndex: index, category })
        };
        
        try {
          this.create(params);
          results.push(params);
        } catch (error) {
          console.error(`Failed to create SWOT entry for ${category}:`, error);
        }
      });
    });
    
    return results;
  },

  // Alias functions for API compatibility
  getByProject(projectId) {
    return this.getForProject(projectId);
  },

  getByTodo(todoId) {
    return this.getForTodo(todoId);
  },

  getByTeam(teamId) {
    return this.getForTeam(teamId);
  },

  getByUserId(userId) {
    return database.select(
      "SELECT * FROM swot_analysis WHERE user_id = @userId AND status = 'active' ORDER BY category, priority DESC, created_at DESC",
      { userId }
    );
  }
};

export default database;