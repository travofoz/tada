#!/usr/bin/env node

/**
 * Database Reset Script for Tada Todo App
 * 
 * This script completely resets the database to a clean state with:
 * - Fresh schema from schema.sql
 * - Default admin and user accounts from seed-data.sql
 * 
 * Usage:
 *   node reset-database.js
 * 
 * WARNING: This will DELETE ALL DATA in the database!
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'tada.db');
const schemaPath = path.join(__dirname, 'schema.sql');
const seedPath = path.join(__dirname, 'seed-data.sql');

console.log('🔄 Resetting Tada database...');

try {
  // Remove existing database
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('🗑️  Removed existing database');
  }

  // Create new database
  const db = new Database(dbPath);
  console.log('📝 Created new database');

  // Enable foreign keys
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');

  // Load and execute schema
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);
  console.log('📋 Applied database schema');

  // Load and execute seed data
  const seedData = fs.readFileSync(seedPath, 'utf8');
  db.exec(seedData);
  console.log('🌱 Applied seed data');

  // Verify setup
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  console.log(`👤 Created ${userCount.count} default users`);
  
  db.close();
  console.log('✅ Database reset complete!');
  console.log('');
  console.log('Default accounts:');
  console.log('  admin@tada.monster (password: admin999) - Admin role');
  console.log('  user@tada.monster  (password: admin999) - User role');

} catch (error) {
  console.error('❌ Error resetting database:', error);
  process.exit(1);
}