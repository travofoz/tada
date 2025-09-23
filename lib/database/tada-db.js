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
    this.initialized = false;
  }

  /**
   * Initialize core system databases (lazy initialization)
   */
  initializeSystemDatabases() {
    if (this.initialized) return;

    // Ensure base directory exists
    if (!fs.existsSync(this.basePath)) {
      fs.mkdirSync(this.basePath, { recursive: true });
    }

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

    this.initialized = true;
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
    return `${userId}.db`;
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
        this.initializeSystemDatabases();
        return this.systemDb;
      case 'teams':
        this.initializeSystemDatabases();
        return this.teamsDb;
      case 'audit':
        this.initializeSystemDatabases();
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
   * Query Builder - converts query objects to SQL
   * Supports: where, orderBy, limit, offset, fields
   */
  buildQuery(table, queryObj = {}) {
    let sql = '';
    const params = {};
    let paramCounter = 0;

    // SELECT fields
    const fields = queryObj.fields ? queryObj.fields.join(', ') : '*';
    sql = `SELECT ${fields} FROM ${table}`;

    // WHERE clause
    if (queryObj.where) {
      const whereConditions = [];
      for (const [field, value] of Object.entries(queryObj.where)) {
        if (typeof value === 'object' && value !== null) {
          // Handle operators: { field: { '>': value } }
          for (const [operator, operatorValue] of Object.entries(value)) {
            const paramKey = `param${paramCounter++}`;
            whereConditions.push(`${field} ${operator} @${paramKey}`);
            params[paramKey] = operatorValue;
          }
        } else if (value === null) {
          // Handle IS NULL
          whereConditions.push(`${field} IS NULL`);
        } else {
          // Simple equality: { field: value }
          const paramKey = `param${paramCounter++}`;
          whereConditions.push(`${field} = @${paramKey}`);
          // Convert booleans to integers for SQLite
          params[paramKey] = typeof value === 'boolean' ? (value ? 1 : 0) : value;
        }
      }
      
      if (whereConditions.length > 0) {
        sql += ` WHERE ${whereConditions.join(' AND ')}`;
      }
    }

    // ORDER BY
    if (queryObj.orderBy) {
      const orderClauses = [];
      if (typeof queryObj.orderBy === 'object') {
        for (const [field, direction] of Object.entries(queryObj.orderBy)) {
          const dir = direction.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
          orderClauses.push(`${field} ${dir}`);
        }
      } else if (typeof queryObj.orderBy === 'string') {
        orderClauses.push(queryObj.orderBy);
      }
      
      if (orderClauses.length > 0) {
        sql += ` ORDER BY ${orderClauses.join(', ')}`;
      }
    }

    // LIMIT
    if (queryObj.limit) {
      sql += ` LIMIT ${parseInt(queryObj.limit)}`;
    }

    // OFFSET
    if (queryObj.offset) {
      sql += ` OFFSET ${parseInt(queryObj.offset)}`;
    }

    return { sql, params };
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

  /**
   * Safe record insertion - ALWAYS IDEMPOTENT (uses INSERT OR IGNORE)
   * With UUIDs, every operation should be unique by design
   */
  insertRecord(context, table, data) {
    // Validate table name (prevent injection)
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    // Validate data is object
    if (!data || typeof data !== 'object') {
      throw new Error('Data must be an object');
    }
    
    const db = this.getContextDatabase(context);
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');
    
    // Always idempotent - safe to retry
    const sql = `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const stmt = db.prepare(sql);
    const result = stmt.run(values);
    
    // Auto-audit logging for user/org databases only
    if (result.changes > 0 && this.shouldAudit(context, table)) {
      this.logAuditChange(context, 'created', table, data.id, null, data);
    }
    
    return {
      insertId: result.lastInsertRowid,
      changes: result.changes,
      wasInserted: result.changes > 0
    };
  }

  /**
   * Strict insert - throws on conflict (special cases only - DON'T USE THIS)
   */
  insertStrict(context, table, data) {
    // Validate table name (prevent injection)
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    // Validate data is object
    if (!data || typeof data !== 'object') {
      throw new Error('Data must be an object');
    }
    
    const db = this.getContextDatabase(context);
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');
    
    // Non-idempotent - will throw on conflict
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const stmt = db.prepare(sql);
    const result = stmt.run(values);
    
    return {
      insertId: result.lastInsertRowid,
      changes: result.changes
    };
  }

  /**
   * Safe record update - no raw SQL
   */
  updateRecord(context, table, id, data) {
    // Validate table name
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    // Validate ID
    if (!id) {
      throw new Error('ID is required for modification');
    }
    
    // Validate data
    if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
      throw new Error('Data must be a non-empty object');
    }
    
    const db = this.getContextDatabase(context);
    
    // Get old data for audit log before update
    let oldData = null;
    if (this.shouldAudit(context, table)) {
      const selectStmt = db.prepare(`SELECT * FROM ${table} WHERE id = ?`);
      oldData = selectStmt.get([id]);
    }
    
    const columns = Object.keys(data);
    const values = Object.values(data);
    const setClause = columns.map(col => `${col} = ?`).join(', ');
    
    const sql = `UPDATE ${table} SET ${setClause} WHERE id = ?`;
    const stmt = db.prepare(sql);
    const result = stmt.run([...values, id]);
    
    // Auto-audit logging for user/org databases only
    if (result.changes > 0 && this.shouldAudit(context, table)) {
      const newData = { ...oldData, ...data };
      this.logAuditChange(context, 'updated', table, id, oldData, newData);
    }
    
    return {
      changes: result.changes
    };
  }

  /**
   * Safe record deletion - no raw SQL
   */
  deleteRecord(context, table, id) {
    // Validate table name
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    // Validate ID
    if (!id) {
      throw new Error('ID is required for removal');
    }
    
    const db = this.getContextDatabase(context);
    
    // Get old data for audit log before deletion
    let oldData = null;
    if (this.shouldAudit(context, table)) {
      const selectStmt = db.prepare(`SELECT * FROM ${table} WHERE id = ?`);
      oldData = selectStmt.get([id]);
    }
    
    const sql = `DELETE FROM ${table} WHERE id = ?`;
    const stmt = db.prepare(sql);
    const result = stmt.run([id]);
    
    // Auto-audit logging for user/org databases only
    if (result.changes > 0 && this.shouldAudit(context, table)) {
      this.logAuditChange(context, 'deleted', table, id, oldData, null);
    }
    
    return {
      changes: result.changes
    };
  }

  /**
   * Check if table should be audited (user/org databases only)
   */
  shouldAudit(context, table) {
    // Only audit user and org databases, not system/teams
    return (context.dbType === 'user' || context.dbType === 'org') && 
           !table.includes('audit') && 
           !table.includes('log');
  }

  /**
   * Get user ID from context for audit logging
   */
  getUserIdForAudit(context) {
    if (context.dbType === 'user') {
      return context.userId;
    } else if (context.dbType === 'org') {
      // For org operations, we'd need to pass userId in context
      return context.auditUserId || 'system';
    }
    return 'system';
  }

  /**
   * Log audit change to appropriate audit table
   */
  logAuditChange(context, actionType, resourceType, resourceId, oldData, newData, changeGroupId = null) {
    try {
      const { uuidv7 } = require('uuidv7');
      
      if (!this.shouldAudit(context, resourceType)) {
        return;
      }

      const auditId = uuidv7();
      const auditGroupId = changeGroupId || uuidv7();
      const userId = this.getUserIdForAudit(context);
      
      const auditData = {
        id: auditId,
        action_type: actionType,
        resource_type: resourceType,
        resource_id: resourceId,
        old_data: oldData ? JSON.stringify(oldData) : null,
        new_data: newData ? JSON.stringify(newData) : null,
        change_group_id: auditGroupId,
        created_at: new Date().toISOString()
      };

      // user_id is not needed in user databases since each user has their own database
      // Only add user_id for org databases where multiple users share the same database

      const auditTable = context.dbType === 'user' ? 'user_audit_log' : 'org_audit_log';
      const db = this.getContextDatabase(context);
      
      const columns = Object.keys(auditData);
      const values = Object.values(auditData);
      const placeholders = columns.map(() => '?').join(', ');
      
      const sql = `INSERT INTO ${auditTable} (${columns.join(', ')}) VALUES (${placeholders})`;
      const stmt = db.prepare(sql);
      stmt.run(values);
      
      return auditGroupId;
    } catch (error) {
      // Don't fail the main operation if audit logging fails
      console.error('Audit logging failed:', error.message);
      return null;
    }
  }

  /**
   * Validate table names to prevent injection
   */
  isValidTableName(table) {
    // Only allow alphanumeric, underscore, and a few specific table names
    const validPattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;
    const maxLength = 64;
    
    return validPattern.test(table) && table.length <= maxLength;
  }

  /**
   * Get database instance for context
   */
  getContextDatabase(context) {
    switch (context.dbType) {
      case 'system':
        this.initializeSystemDatabases();
        return this.systemDb;
      case 'teams':
        this.initializeSystemDatabases();
        return this.teamsDb;
      case 'user':
        return this.getUserDb(context.userId);
      case 'org':
        return this.getOrgDb(context.orgId);
      default:
        throw new Error(`Invalid database context: ${context.dbType}`);
    }
  }

  /**
   * Execute operations in a transaction with automatic rollback
   */
  transaction(context, operations) {
    const db = this.getContextDatabase(context);
    
    // Create transaction that auto-rollbacks on any error
    const txn = db.transaction((ops) => {
      const results = [];
      for (const operation of ops) {
        try {
          let result;
          switch (operation.type) {
            case 'insert':
              result = this.insertRecord(context, operation.table, operation.data);
              break;
            case 'update':
              result = this.updateRecord(context, operation.table, operation.id, operation.data);
              break;
            case 'delete':
              result = this.deleteRecord(context, operation.table, operation.id);
              break;
            case 'query':
              result = this.query(context, operation.sql, operation.params);
              break;
            case 'queryOne':
              result = this.queryOne(context, operation.sql, operation.params);
              break;
            default:
              throw new Error(`Invalid operation type: ${operation.type}`);
          }
          results.push(result);
        } catch (error) {
          // Error will cause automatic rollback
          throw new Error(`Transaction failed at operation ${results.length}: ${error.message}`);
        }
      }
      return results;
    });
    
    return txn(operations);
  }

  /**
   * Idempotent insert - insert only if record doesn't exist
   */
  insertIdempotent(context, table, data, conflictColumns = ['id']) {
    // Validate table name
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    // Validate data
    if (!data || typeof data !== 'object') {
      throw new Error('Data must be an object');
    }
    
    const db = this.getContextDatabase(context);
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');
    
    // Use INSERT OR IGNORE for idempotency
    const sql = `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const stmt = db.prepare(sql);
    const result = stmt.run(values);
    
    return {
      insertId: result.lastInsertRowid,
      changes: result.changes,
      wasInserted: result.changes > 0
    };
  }

  /**
   * Idempotent upsert - insert or update if exists
   */
  upsert(context, table, data, conflictColumns = ['id']) {
    // Validate inputs
    if (!this.isValidTableName(table)) {
      throw new Error(`Invalid table name: ${table}`);
    }
    
    if (!data || typeof data !== 'object') {
      throw new Error('Data must be an object');
    }
    
    const db = this.getContextDatabase(context);
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');
    
    // Build UPDATE clause for conflicts
    const updateColumns = columns.filter(col => !conflictColumns.includes(col));
    const updateClause = updateColumns.map(col => `${col} = excluded.${col}`).join(', ');
    
    let sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    
    if (updateColumns.length > 0) {
      sql += ` ON CONFLICT(${conflictColumns.join(', ')}) DO UPDATE SET ${updateClause}`;
    } else {
      sql += ` ON CONFLICT(${conflictColumns.join(', ')}) DO NOTHING`;
    }
    
    const stmt = db.prepare(sql);
    const result = stmt.run(values);
    
    return {
      insertId: result.lastInsertRowid,
      changes: result.changes,
      wasInserted: result.changes > 0 && result.lastInsertRowid,
      wasUpdated: result.changes > 0 && !result.lastInsertRowid
    };
  }

  /**
   * Safe rollback point - creates savepoint for nested transactions
   */
  savepoint(context, name, operations) {
    const db = this.getContextDatabase(context);
    
    try {
      db.prepare(`SAVEPOINT ${name}`).run();
      
      const results = [];
      for (const operation of operations) {
        const result = this.executeOperation(context, operation);
        results.push(result);
      }
      
      db.prepare(`RELEASE SAVEPOINT ${name}`).run();
      return results;
      
    } catch (error) {
      // Rollback to savepoint on any error
      db.prepare(`ROLLBACK TO SAVEPOINT ${name}`).run();
      db.prepare(`RELEASE SAVEPOINT ${name}`).run();
      throw new Error(`Savepoint ${name} rolled back: ${error.message}`);
    }
  }

  /**
   * Execute a single operation (helper for transactions)
   */
  executeOperation(context, operation) {
    switch (operation.type) {
      case 'insert':
        return this.insertRecord(context, operation.table, operation.data);
      case 'update':
        return this.updateRecord(context, operation.table, operation.id, operation.data);
      case 'delete':
        return this.deleteRecord(context, operation.table, operation.id);
      case 'upsert':
        return this.upsert(context, operation.table, operation.data, operation.conflictColumns);
      case 'insertIdempotent':
        return this.insertIdempotent(context, operation.table, operation.data, operation.conflictColumns);
      case 'query':
        return this.query(context, operation.sql, operation.params);
      case 'queryOne':
        return this.queryOne(context, operation.sql, operation.params);
      default:
        throw new Error(`Invalid operation type: ${operation.type}`);
    }
  }
}

// Singleton instance
const dbManager = new MultiDatabaseManager();

/**
 * Database operations interface - All operations use parameterized queries
 * NO RAW SQL IN API ROUTES - Use services only
 */
export const tadaDb = {
  /**
   * System database operations - Users, organizations, global settings
   */
  system: {
    /**
     * Execute SELECT query with parameters
     * @param {string} sql - Complete SQL SELECT statement with @param placeholders
     * @param {Object} params - Parameters object
     * @returns {Array} Array of matching records
     */
    select: (table, sqlOrQuery, params) => {
      if (typeof sqlOrQuery === 'string') {
        // Legacy SQL mode
        return dbManager.query({ dbType: 'system' }, sqlOrQuery, params);
      } else {
        // Query builder mode
        const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
        return dbManager.query({ dbType: 'system' }, sql, queryParams);
      }
    },
    
    /**
     * Execute SELECT query returning single record
     * @param {string} sql - Complete SQL SELECT statement with @param placeholders
     * @param {Object} params - Parameters object  
     * @returns {Object|undefined} Single record or undefined
     */
    selectOne: (table, sqlOrQuery, params) => {
      if (typeof sqlOrQuery === 'string') {
        // Legacy SQL mode
        return dbManager.queryOne({ dbType: 'system' }, sqlOrQuery, params);
      } else {
        // Query builder mode
        const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
        return dbManager.queryOne({ dbType: 'system' }, sql, queryParams);
      }
    },
    
    /**
     * Insert record (always idempotent with INSERT OR IGNORE)
     * @param {string} table - Table name
     * @param {Object} data - Data object with column names as keys
     * @returns {Object} Result with insertId, changes, wasInserted
     */
    insert: (table, data) => dbManager.insertRecord({ dbType: 'system' }, table, data),
    
    /**
     * Update record by ID
     * @param {string} table - Table name
     * @param {string} id - Record ID
     * @param {Object} data - Data to update
     * @returns {Object} Result with changes count
     */
    update: (table, id, data) => dbManager.updateRecord({ dbType: 'system' }, table, id, data),
    
    /**
     * Delete record by ID
     * @param {string} table - Table name
     * @param {string} id - Record ID to delete
     * @returns {Object} Result with changes count
     */
    delete: (table, id) => dbManager.deleteRecord({ dbType: 'system' }, table, id),
    
    /**
     * DON'T USE - Insert with strict failure on conflict
     * @param {string} table - Table name
     * @param {Object} data - Data object
     * @returns {Object} Result with insertId, changes
     */
    insertStrict: (table, data) => dbManager.insertStrict({ dbType: 'system' }, table, data), // DON'T USE
    
    /**
     * Upsert - Insert or update on conflict
     * @param {string} table - Table name
     * @param {Object} data - Data object
     * @param {Array} conflictColumns - Columns to check for conflicts
     * @returns {Object} Result with insertId, changes, wasInserted, wasUpdated
     */
    upsert: (table, data, conflictColumns) => dbManager.upsert({ dbType: 'system' }, table, data, conflictColumns),
    
    /**
     * Execute transaction with automatic rollback on error
     * @param {Array} operations - Array of operation objects
     * @returns {Array} Array of operation results
     */
    transaction: (operations) => dbManager.transaction({ dbType: 'system' }, operations),
    
    /**
     * Execute operations within savepoint
     * @param {string} name - Savepoint name
     * @param {Array} operations - Array of operation objects
     * @returns {Array} Array of operation results
     */
    savepoint: (name, operations) => dbManager.savepoint({ dbType: 'system' }, name, operations),
  },

  /**
   * User database operations - Personal projects, tasks, notes
   * @param {string} userId - User ID for database selection
   * @returns {Object} Database interface for user
   */
  user: (userId) => {
    const context = { dbType: 'user', userId };
    return {
      /**
       * Execute SELECT query - supports both SQL and query objects
       * @param {string} table - Table name
       * @param {string|Object} sqlOrQuery - SQL string OR query object
       * @param {Object} params - Parameters (only for SQL mode)
       * @returns {Array} Query results
       */
      select: (table, sqlOrQuery, params) => {
        if (typeof sqlOrQuery === 'string') {
          // Legacy SQL mode
          return dbManager.query(context, sqlOrQuery, params);
        } else {
          // Query builder mode
          const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
          console.log('DEBUG: Generated SQL =', sql);
          console.log('DEBUG: Query params =', queryParams);
          console.log('DEBUG: Database context =', context);
          return dbManager.query(context, sql, queryParams);
        }
      },
      
      /**
       * Execute SELECT query returning single record - supports both SQL and query objects  
       * @param {string} table - Table name
       * @param {string|Object} sqlOrQuery - SQL string OR query object
       * @param {Object} params - Parameters (only for SQL mode)
       * @returns {Object|undefined} Single record or undefined
       */
      selectOne: (table, sqlOrQuery, params) => {
        if (typeof sqlOrQuery === 'string') {
          // Legacy SQL mode
          return dbManager.queryOne(context, sqlOrQuery, params);
        } else {
          // Query builder mode
          const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
          return dbManager.queryOne(context, sql, queryParams);
        }
      },
      
      /**
       * Insert record (always idempotent)
       * @param {string} table - Table name
       * @param {Object} data - Data object
       * @returns {Object} Result with insertId, changes, wasInserted
       */
      insert: (table, data) => dbManager.insertRecord(context, table, data),
      
      /**
       * Update record by ID
       * @param {string} table - Table name
       * @param {Object} data - Data to update
       * @param {Object} whereConditions - WHERE conditions
       * @returns {Object} Result with changes count
       */
      update: (table, data, whereConditions) => {
        // Convert to single ID format for now
        const id = whereConditions.id;
        return dbManager.updateRecord(context, table, id, data);
      },
      
      /**
       * Delete records
       * @param {string} table - Table name
       * @param {Object} whereConditions - WHERE conditions
       * @returns {Object} Result with changes count
       */
      delete: (table, whereConditions) => {
        // Convert to single ID format for now
        const id = whereConditions.id;
        return dbManager.deleteRecord(context, table, id);
      },
      
      /**
       * Execute transaction with automatic rollback on error
       * @param {Function} fn - Async function to execute within transaction
       * @returns {*} Result of the transaction function
       */
      transaction: (fn) => {
        const db = dbManager.getContextDatabase(context);
        return db.transaction(fn);
      },
      
    };
  },

  /**
   * Organization database operations - Org projects, members, settings
   * @param {string} orgId - Organization ID for database selection
   * @returns {Object} Database interface for organization
   */
  org: (orgId) => {
    const context = { dbType: 'org', orgId };
    return {
      /**
       * Execute SELECT query - supports both SQL and query objects
       * @param {string} table - Table name
       * @param {string|Object} sqlOrQuery - SQL string OR query object
       * @param {Object} params - Parameters (only for SQL mode)
       * @returns {Array} Query results
       */
      select: (table, sqlOrQuery, params) => {
        if (typeof sqlOrQuery === 'string') {
          return dbManager.query(context, sqlOrQuery, params);
        } else {
          const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
          return dbManager.query(context, sql, queryParams);
        }
      },
      
      /**
       * Execute SELECT query returning single record - supports both SQL and query objects
       * @param {string} table - Table name
       * @param {string|Object} sqlOrQuery - SQL string OR query object
       * @param {Object} params - Parameters (only for SQL mode)
       * @returns {Object|undefined} Single record or undefined
       */
      selectOne: (table, sqlOrQuery, params) => {
        if (typeof sqlOrQuery === 'string') {
          return dbManager.queryOne(context, sqlOrQuery, params);
        } else {
          const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
          return dbManager.queryOne(context, sql, queryParams);
        }
      },
      
      /**
       * Insert record (always idempotent)
       * @param {string} table - Table name
       * @param {Object} data - Data object
       * @returns {Object} Result with insertId, changes, wasInserted
       */
      insert: (table, data) => dbManager.insertRecord(context, table, data),
      
      /**
       * Update record by ID
       * @param {string} table - Table name
       * @param {Object} data - Data to update
       * @param {Object} whereConditions - WHERE conditions
       * @returns {Object} Result with changes count
       */
      update: (table, data, whereConditions) => {
        const id = whereConditions.id;
        return dbManager.updateRecord(context, table, id, data);
      },
      
      /**
       * Delete records
       * @param {string} table - Table name
       * @param {Object} whereConditions - WHERE conditions
       * @returns {Object} Result with changes count
       */
      delete: (table, whereConditions) => {
        const id = whereConditions.id;
        return dbManager.deleteRecord(context, table, id);
      },
      
      /**
       * Execute transaction with automatic rollback on error
       * @param {Function} fn - Async function to execute within transaction
       * @returns {*} Result of the transaction function
       */
      transaction: (fn) => {
        const db = dbManager.getContextDatabase(context);
        return db.transaction(fn);
      },
      
    };
  },

  /**
   * Teams database operations - Team metadata, memberships, permissions
   */
  teams: {
    /**
     * Execute SELECT query - supports both SQL and query objects
     * @param {string} table - Table name
     * @param {string|Object} sqlOrQuery - SQL string OR query object
     * @param {Object} params - Parameters (only for SQL mode)
     * @returns {Array} Query results
     */
    select: (table, sqlOrQuery, params) => {
      const context = { dbType: 'teams' };
      if (typeof sqlOrQuery === 'string') {
        return dbManager.query(context, sqlOrQuery, params);
      } else {
        const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
        return dbManager.query(context, sql, queryParams);
      }
    },
    
    /**
     * Execute SELECT query returning single record - supports both SQL and query objects
     * @param {string} table - Table name
     * @param {string|Object} sqlOrQuery - SQL string OR query object
     * @param {Object} params - Parameters (only for SQL mode)
     * @returns {Object|undefined} Single record or undefined
     */
    selectOne: (table, sqlOrQuery, params) => {
      const context = { dbType: 'teams' };
      if (typeof sqlOrQuery === 'string') {
        return dbManager.queryOne(context, sqlOrQuery, params);
      } else {
        const { sql, params: queryParams } = dbManager.buildQuery(table, sqlOrQuery);
        return dbManager.queryOne(context, sql, queryParams);
      }
    },
    
    /**
     * Insert record (always idempotent)
     * @param {string} table - Table name
     * @param {Object} data - Data object
     * @returns {Object} Result with insertId, changes, wasInserted
     */
    insert: (table, data) => dbManager.insertRecord({ dbType: 'teams' }, table, data),
    
    /**
     * Update record by ID
     * @param {string} table - Table name
     * @param {Object} data - Data to update
     * @param {Object} whereConditions - WHERE conditions
     * @returns {Object} Result with changes count
     */
    update: (table, data, whereConditions) => {
      const id = whereConditions.id;
      return dbManager.updateRecord({ dbType: 'teams' }, table, id, data);
    },
    
    /**
     * Delete records
     * @param {string} table - Table name
     * @param {Object} whereConditions - WHERE conditions
     * @returns {Object} Result with changes count
     */
    delete: (table, whereConditions) => {
      const id = whereConditions.id;
      return dbManager.deleteRecord({ dbType: 'teams' }, table, id);
    },
    
    /**
     * Execute transaction with automatic rollback on error
     * @param {Function} fn - Async function to execute within transaction
     * @returns {*} Result of the transaction function
     */
    transaction: (fn) => {
      const db = dbManager.getContextDatabase({ dbType: 'teams' });
      return db.transaction(fn)();
    },
    
  },

  /**
   * Create new user database with schema
   * @param {string} userId - User ID
   * @returns {Object} Database connection
   */
  createUserDatabase: (userId) => dbManager.createUserDatabase(userId),
  
  /**
   * Create new organization database with schema
   * @param {string} orgId - Organization ID
   * @returns {Object} Database connection
   */
  createOrgDatabase: (orgId) => dbManager.createOrgDatabase(orgId),
  
  /**
   * Close all database connections and clean up
   */
  close: () => dbManager.close()
};

// Export dbManager for other modules
export { dbManager };

export default tadaDb;