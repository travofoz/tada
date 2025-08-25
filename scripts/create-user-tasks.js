#!/usr/bin/env node

/**
 * Create demo tasks in admin user's database following fractal architecture
 */

const Database = require('better-sqlite3');
const crypto = require('crypto');

async function createUserTasks() {
  console.log('🚀 Creating demo tasks for admin user...\n');
  
  // Get admin user ID from system.db
  const systemDb = new Database('system.db');
  const adminUser = systemDb.prepare('SELECT id FROM users WHERE email = ?').get('admin@tada');
  if (!adminUser) {
    console.error('Admin user not found in system.db');
    process.exit(1);
  }
  
  const adminUserId = adminUser.id;
  systemDb.close();
  
  // Create user database
  const userDb = new Database(`${adminUserId}.db`);
  
  // Create tasks table if it doesn't exist
  userDb.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'not_started',
      priority TEXT DEFAULT 'medium',
      is_project INTEGER DEFAULT 0,
      parent_id TEXT,
      position INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  const now = new Date().toISOString();
  
  // Insert demo projects (tasks with is_project=1)
  const insertTask = userDb.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, is_project, parent_id, position, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  // Create main project
  const projectId1 = crypto.randomUUID();
  insertTask.run(
    projectId1,
    'TADA Task Management System',
    'Core task management platform with fractal architecture',
    'in_progress',
    'high',
    1,
    null,
    0,
    now,
    now
  );
  console.log('✅ Project created: TADA Task Management System');
  
  // Add tasks under the main project
  const tasks1 = [
    { title: 'Implement unified task architecture', description: 'Fractal task system with recursive projects', priority: 'high' },
    { title: 'Fix authentication flow', description: 'NextAuth integration with multi-database system', priority: 'medium' },
    { title: 'Create bootstrap scripts', description: 'Automated setup for demo data', priority: 'low' }
  ];
  
  tasks1.forEach((task, index) => {
    const taskId = crypto.randomUUID();
    insertTask.run(
      taskId,
      task.title,
      task.description,
      'not_started',
      task.priority,
      0,
      projectId1,
      index,
      now,
      now
    );
    console.log(`  ✅ Task created: ${task.title}`);
  });
  
  // Create second project
  const projectId2 = crypto.randomUUID();
  insertTask.run(
    projectId2,
    'AI Integration',
    'Claude AI assistant for task estimation and management',
    'planning',
    'medium',
    1,
    null,
    1,
    now,
    now
  );
  console.log('✅ Project created: AI Integration');
  
  // Add tasks under AI project
  const tasks2 = [
    { title: 'Task estimation AI', description: 'Auto-estimate task complexity', priority: 'medium' },
    { title: 'Smart task suggestions', description: 'AI-powered task recommendations', priority: 'low' }
  ];
  
  tasks2.forEach((task, index) => {
    const taskId = crypto.randomUUID();
    insertTask.run(
      taskId,
      task.title,
      task.description,
      'not_started',
      task.priority,
      0,
      projectId2,
      index,
      now,
      now
    );
    console.log(`  ✅ Task created: ${task.title}`);
  });
  
  userDb.close();
  console.log(`\\n🎉 Demo tasks created in ${adminUserId}.db!`);
}

createUserTasks().catch(console.error);