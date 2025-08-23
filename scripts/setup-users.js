#!/usr/bin/env node

/**
 * Setup test users for Tada todo app
 * Creates admin@tada.monster (admin999) and user@tada.monster (user999)
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

// Simple UUID v4 generator
function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Database setup
function getDatabase() {
  const dbPath = path.join(process.cwd(), 'tada.db');
  const db = new Database(dbPath);
  
  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('cache_size = 10000');
  db.pragma('foreign_keys = ON');
  
  return db;
}

// Initialize schema
function initializeSchema(db) {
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
  `;
  
  db.exec(schema);
}

async function createUser(db, { name, email, password, role = 'user' }) {
  // Check if user already exists
  const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (existingUser) {
    throw new Error('User already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);
  
  // Generate UUID for user
  const id = uuid();
  
  // Create user
  const stmt = db.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)');
  stmt.run(id, name, email, passwordHash, role);
  
  return { id, name, email, role };
}

async function setupUsers() {
  console.log('🔧 Setting up test users for Tada...')

  const db = getDatabase();
  initializeSchema(db);

  try {
    // Create admin user
    console.log('Creating admin user...')
    await createUser(db, {
      name: 'Admin User',
      email: 'admin@tada.monster',
      password: 'admin999',
      role: 'admin'
    })
    console.log('✅ Admin user created: admin@tada.monster / admin999')

    // Create regular user
    console.log('Creating regular user...')
    await createUser(db, {
      name: 'Regular User', 
      email: 'user@tada.monster',
      password: 'user999',
      role: 'user'
    })
    console.log('✅ Regular user created: user@tada.monster / user999')

    console.log('\n🎉 Test users setup complete!')
    console.log('You can now login with either account at http://159.203.92.45:3700/auth/login')
    
  } catch (error) {
    if (error.message === 'User already exists') {
      console.log('⚠️  Users already exist, skipping creation')
    } else {
      console.error('❌ Error setting up users:', error.message)
      process.exit(1)
    }
  } finally {
    db.close();
  }
}

setupUsers()