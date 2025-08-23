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

    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos(user_id);
    CREATE INDEX IF NOT EXISTS idx_todos_project_id ON todos(project_id);
    CREATE INDEX IF NOT EXISTS idx_todos_status ON todos(status);
    CREATE INDEX IF NOT EXISTS idx_todos_parent_id ON todos(parent_id);
    CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);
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

    -- Add indexes for performance
    CREATE INDEX IF NOT EXISTS idx_time_sessions_user_id ON time_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_time_sessions_todo_id ON time_sessions(todo_id);
    CREATE INDEX IF NOT EXISTS idx_time_sessions_start_time ON time_sessions(start_time);
    CREATE INDEX IF NOT EXISTS idx_running_timers_user_id ON running_timers(user_id);
    CREATE INDEX IF NOT EXISTS idx_files_todo_id ON files(todo_id);
    CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON files(uploaded_by);
  `;

  try {
    db.exec(phase1Schema);
    console.log('✅ Phase 1 database enhancements applied');
  } catch (error) {
    console.error('⚠️ Phase 1 schema error (might be already applied):', error.message);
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
  create({ id, userId, projectId, categoryId, parentId, title, description, content, status = 'pending', priority = 'medium', dueDate }) {
    return database.insert(
      `INSERT INTO todos (id, user_id, project_id, category_id, parent_id, title, description, content, status, priority, due_date)
       VALUES (@id, @userId, @projectId, @categoryId, @parentId, @title, @description, @content, @status, @priority, @dueDate)`,
      { id, userId, projectId, categoryId, parentId, title, description, content, status, priority, dueDate }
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
          billable: true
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

export default database;