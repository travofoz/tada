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

export default database;