#!/usr/bin/env node

/**
 * Create demo projects in tada.db
 */

const Database = require('better-sqlite3');
const crypto = require('crypto');

async function createDemoProjects() {
  console.log('🚀 Creating demo projects...\n');
  
  const db = new Database('tada.db');
  
  // Get admin user ID
  const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@tada');
  if (!adminUser) {
    console.error('Admin user not found. Run user creation first.');
    process.exit(1);
  }
  
  const now = new Date().toISOString();
  
  // Create demo projects
  const insertProject = db.prepare(`
    INSERT OR REPLACE INTO projects (id, name, description, owner_id, status, priority, methodology, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const projects = [
    {
      name: 'TADA Task Management System',
      description: 'Core task management platform with fractal architecture',
      status: 'active',
      priority: 'high',
      methodology: 'board'
    },
    {
      name: 'Authentication & User Management',
      description: 'NextAuth integration with multi-database user system',
      status: 'active', 
      priority: 'medium',
      methodology: 'board'
    },
    {
      name: 'AI Assistant Integration',
      description: 'Claude AI integration for task estimation and assistance',
      status: 'on_hold',
      priority: 'low',
      methodology: 'waterfall'
    }
  ];
  
  projects.forEach(project => {
    const projectId = crypto.randomUUID();
    insertProject.run(
      projectId,
      project.name,
      project.description,
      adminUser.id,
      project.status,
      project.priority,
      project.methodology,
      now,
      now
    );
    console.log(`✅ Project created: ${project.name}`);
  });
  
  db.close();
  console.log('\n🎉 Demo projects created!');
}

createDemoProjects().catch(console.error);