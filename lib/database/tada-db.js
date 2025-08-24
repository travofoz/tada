import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

/**
 * Multi-Database Manager for TADA
 * Handles routing queries to appropriate databases based on context
 */

class MultiDatabaseManager {
  constructor() {
    this.connections = new Map();
    this.basePath = path.join(process.cwd(), 'databases');
    this.systemDb = null;
    this.teamsDb = null;
    this.auditDb = null;
    
    // Ensure base directory exists
    if (!fs.existsSync(this.basePath)) {
      fs.mkdirSync(this.basePath, { recursive: true });
    }
    
    this.initializeSystemDatabases();
  }

  /**
   * Initialize core system databases
   */
  initializeSystemDatabases() {
    // System database
    this.systemDb = this.getDatabase(path.join(this.basePath, 'system.db'));
    
    // Teams database  
    this.teamsDb = this.getDatabase(path.join(this.basePath, 'teams.db'));
    
    // Audit database
    this.auditDb = this.getDatabase(path.join(this.basePath, 'teams-audit.db'));
    
    // Load schemas
    this.loadSchema(this.systemDb, 'system-schema.sql');
    this.loadSchema(this.teamsDb, 'teams-schema.sql'); 
    this.loadSchema(this.auditDb, 'teams-audit-schema.sql');
    
    console.log('✅ System databases initialized');
  }

  /**
   * Get or create database connection
   */
  getDatabase(dbPath) {
    if (this.connections.has(dbPath)) {
      return this.connections.get(dbPath);
    }

    // Ensure directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const db = new Database(dbPath);
    
    // Configure SQLite optimizations
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
    db.pragma('cache_size = 10000');
    db.pragma('foreign_keys = ON');
    
    this.connections.set(dbPath, db);
    return db;
  }

  /**
   * Load schema from file
   */
  loadSchema(db, schemaFile) {
    const schemaPath = path.join(process.cwd(), 'scripts', 'schemas', schemaFile);
    if (fs.existsSync(schemaPath)) {
      try {
        const schema = fs.readFileSync(schemaPath, 'utf8');
        db.exec(schema);
      } catch (error) {
        // Ignore table exists errors - schemas should use IF NOT EXISTS
        if (!error.message.includes('already exists')) {
          console.error(`Schema loading error for ${schemaFile}:`, error.message);
          throw error;
        }
      }
    } else {
      console.warn(`Schema file not found: ${schemaPath}`);
    }
  }

  /**
   * Get user database path
   */
  getUserDbPath(userId) {
    return path.join(this.basePath, 'users', `${userId}.db`);
  }

  /**
   * Get organization database path  
   */
  getOrgDbPath(orgId) {
    return path.join(this.basePath, 'orgs', `${orgId}.db`);
  }

  /**
   * Get user database connection
   */
  getUserDb(userId) {
    const dbPath = this.getUserDbPath(userId);
    const isNewDb = !this.connections.has(dbPath);
    const db = this.getDatabase(dbPath);
    
    // Load schema if database is new
    if (isNewDb) {
      this.loadSchema(db, 'user-schema.sql');
    }
    
    return db;
  }

  /**
   * Get organization database connection
   */
  getOrgDb(orgId) {
    const dbPath = this.getOrgDbPath(orgId);
    const isNewDb = !this.connections.has(dbPath);
    const db = this.getDatabase(dbPath);
    
    // Load schema if database is new
    if (isNewDb) {
      this.loadSchema(db, 'org-schema.sql');
    }
    
    return db;
  }

  /**
   * Create new user database
   */
  async createUserDatabase(userId) {
    const dbPath = this.getUserDbPath(userId);
    
    // Don't recreate if exists
    if (fs.existsSync(dbPath)) {
      return this.getUserDb(userId);
    }
    
    const db = this.getUserDb(userId); // This will create and initialize
    
    console.log(`✅ User database created: ${userId}`);
    return db;
  }

  /**
   * Create new organization database
   */
  async createOrgDatabase(orgId) {
    const dbPath = this.getOrgDbPath(orgId);
    
    // Don't recreate if exists
    if (fs.existsSync(dbPath)) {
      return this.getOrgDb(orgId);
    }
    
    const db = this.getOrgDb(orgId); // This will create and initialize
    
    console.log(`✅ Organization database created: ${orgId}`);
    return db;
  }

  /**
   * Get appropriate database for project context
   */
  getProjectDb(userId, teamId = null, orgId = null) {
    if (orgId) {
      return this.getOrgDb(orgId);
    } else if (teamId) {
      return this.teamsDb;
    } else {
      return this.getUserDb(userId);
    }
  }

  /**
   * Get database for context - NEVER trust user input in SQL
   */
  getDbForContext(context) {
    const { userId, teamId, orgId, dbType } = context;
    
    switch (dbType) {
      case 'system':
        return this.systemDb;
      case 'teams':
        return this.teamsDb;
      case 'audit':
        return this.auditDb;
      case 'user':
        if (!userId || typeof userId !== 'string') {
          throw new Error('Invalid userId for user database');
        }
        return this.getUserDb(userId);
      case 'org':
        if (!orgId || typeof orgId !== 'string') {
          throw new Error('Invalid orgId for org database');
        }
        return this.getOrgDb(orgId);
      default:
        return this.getProjectDb(userId, teamId, orgId);
    }
  }

  /**
   * Execute query with parameterized statements
   * User input goes through params - not concatenated into SQL
   */
  query(context, sql, params = {}) {
    const db = this.getDbForContext(context);
    
    try {
      const stmt = db.prepare(sql);
      
      // ALWAYS use object params for safety - no positional params
      if (Array.isArray(params)) {
        throw new Error('Use object params only - no positional params allowed');
      }
      
      return stmt.all(params);
    } catch (error) {
      console.error('Database query error:', { sql: sql.substring(0, 100), error: error.message });
      throw new Error('Database query failed');
    }
  }

  /**
   * Execute single row query with parameterized statements
   */
  queryOne(context, sql, params = {}) {
    const db = this.getDbForContext(context);
    
    try {
      const stmt = db.prepare(sql);
      
      // ALWAYS use object params for safety
      if (Array.isArray(params)) {
        throw new Error('Use object params only - no positional params allowed');
      }
      
      return stmt.get(params);
    } catch (error) {
      console.error('Database queryOne error:', { sql: sql.substring(0, 100), error: error.message });
      throw new Error('Database query failed');
    }
  }

  /**
   * Execute insert/update/delete with parameterized statements
   */
  execute(context, sql, params = {}) {
    const db = this.getDbForContext(context);
    
    try {
      const stmt = db.prepare(sql);
      
      // ALWAYS use object params for safety
      if (Array.isArray(params)) {
        throw new Error('Use object params only - no positional params allowed');
      }
      
      return stmt.run(params);
    } catch (error) {
      console.error('Database execute error:', { sql: sql.substring(0, 100), error: error.message });
      throw new Error('Database operation failed');
    }
  }

  /**
   * Execute cross-database query using ATTACH
   * SQLite's ATTACH feature for linking multiple databases
   */
  crossDbQuery(primaryContext, attachments, sql, params = {}) {
    const primaryDb = this.getDbForContext(primaryContext);
    
    try {
      // ATTACH other databases - SQLite handles this perfectly
      attachments.forEach(({ alias, context }) => {
        const attachDb = this.getDbForContext(context);
        const attachPath = attachDb.name; // Get database file path
        
        // ATTACH database with alias - completely safe
        primaryDb.prepare(`ATTACH DATABASE ? AS ?`).run(attachPath, alias);
      });
      
      // Execute the cross-database query
      const stmt = primaryDb.prepare(sql);
      const results = stmt.all(params);
      
      // DETACH databases to clean up
      attachments.forEach(({ alias }) => {
        primaryDb.prepare(`DETACH DATABASE ?`).run(alias);
      });
      
      return results;
    } catch (error) {
      // Clean up on error
      attachments.forEach(({ alias }) => {
        try {
          primaryDb.prepare(`DETACH DATABASE ?`).run(alias);
        } catch (detachError) {
          // Ignore detach errors on cleanup
        }
      });
      
      console.error('Cross-database query error:', { error: error.message });
      throw new Error('Cross-database query failed');
    }
  }

  /**
   * Memory cleanup - SQLite is efficient but let's be good citizens
   */
  optimize() {
    this.connections.forEach(db => {
      try {
        // SQLite pragma optimizations
        db.pragma('optimize'); // SQLite internal optimization
        db.pragma('wal_checkpoint(TRUNCATE)'); // Clean up WAL file
      } catch (error) {
        console.warn('Database optimization warning:', error.message);
      }
    });
  }

  /**
   * Close all database connections
   */
  close() {
    this.optimize(); // Clean up before closing
    this.connections.forEach(db => {
      try {
        db.close();
      } catch (error) {
        console.warn('Database close warning:', error.message);
      }
    });
    this.connections.clear();
  }

  /**
   * Get memory usage stats
   */
  getMemoryStats() {
    const stats = {};
    this.connections.forEach((db, path) => {
      try {
        const result = db.prepare('PRAGMA page_count').get();
        const pageSize = db.prepare('PRAGMA page_size').get();
        stats[path] = {
          pages: result.page_count,
          pageSize: pageSize.page_size,
          totalSize: result.page_count * pageSize.page_size
        };
      } catch (error) {
        stats[path] = { error: error.message };
      }
    });
    return stats;
  }
}

// Singleton instance
const dbManager = new MultiDatabaseManager();

// Database operations interface
export const tadaDb = {
  // System database operations
  system: {
    query: (sql, params) => dbManager.query({ dbType: 'system' }, sql, params),
    queryOne: (sql, params) => dbManager.queryOne({ dbType: 'system' }, sql, params),
    execute: (sql, params) => dbManager.execute({ dbType: 'system' }, sql, params),
  },

  // User database operations
  user: (userId) => ({
    query: (sql, params) => dbManager.query({ dbType: 'user', userId }, sql, params),
    queryOne: (sql, params) => dbManager.queryOne({ dbType: 'user', userId }, sql, params),
    execute: (sql, params) => dbManager.execute({ dbType: 'user', userId }, sql, params),
  }),

  // Organization database operations
  org: (orgId) => ({
    query: (sql, params) => dbManager.query({ dbType: 'org', orgId }, sql, params),
    queryOne: (sql, params) => dbManager.queryOne({ dbType: 'org', orgId }, sql, params),
    execute: (sql, params) => dbManager.execute({ dbType: 'org', orgId }, sql, params),
  }),

  // Teams database operations
  teams: {
    query: (sql, params) => dbManager.query({ dbType: 'teams' }, sql, params),
    queryOne: (sql, params) => dbManager.queryOne({ dbType: 'teams' }, sql, params),
    execute: (sql, params) => dbManager.execute({ dbType: 'teams' }, sql, params),
  },

  // Utility functions
  createUserDatabase: (userId) => dbManager.createUserDatabase(userId),
  createOrgDatabase: (orgId) => dbManager.createOrgDatabase(orgId),
  close: () => dbManager.close()
};

// Export dbManager for other modules
export { dbManager };

export default tadaDb;