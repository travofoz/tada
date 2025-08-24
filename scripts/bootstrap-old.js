#!/usr/bin/env node

/**
 * Bootstrap script for fresh TADA installation
 * Creates multi-database structure with demo accounts and data
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { uuidv7 } = require('uuidv7');

// Generate random 4-word passwords
function generatePassword() {
  const words = [
    'apple', 'banana', 'cherry', 'dragon', 'eagle', 'forest', 'garden', 'harbor',
    'island', 'jungle', 'kitten', 'lemon', 'mountain', 'ocean', 'palace', 'quiet',
    'river', 'sunset', 'tiger', 'umbrella', 'village', 'winter', 'yellow', 'zebra'
  ];
  return Array.from({length: 4}, () => words[Math.floor(Math.random() * words.length)]).join('-');
}

async function createDatabase(dbPath, schemaPath) {
  console.log(`Creating database: ${dbPath}`);
  
  // Ensure directory exists
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  const db = new Database(dbPath);
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);
  return db;
}

async function bootstrap() {
  console.log('🚀 Starting TADA bootstrap process...\n');
  
  // Generate passwords
  const adminPassword = generatePassword();
  const userPassword = generatePassword();
  const orgPassword = generatePassword();
  
  console.log('Generated passwords:');
  console.log(`  Admin: ${adminPassword}`);
  console.log(`  User:  ${userPassword}`);
  console.log(`  Org:   ${orgPassword}\n`);
  
  // Create databases
  console.log('📁 Creating database files...');
  const systemDb = await createDatabase('./databases/system.db', './scripts/schemas/system-schema.sql');
  const teamsDb = await createDatabase('./databases/teams.db', './scripts/schemas/teams-schema.sql');
  const auditDb = await createDatabase('./databases/teams-audit.db', './scripts/schemas/teams-audit-schema.sql');
  
  // Generate all IDs first
  const adminId = uuidv7();
  const userId = uuidv7();
  const orgId = uuidv7();
  const orgUserId = uuidv7();
  
  // User databases - use UUIDs not emails
  const adminUserDb = await createDatabase(`./databases/users/${adminId}.db`, './scripts/schemas/user-schema.sql');
  const demoUserDb = await createDatabase(`./databases/users/${userId}.db`, './scripts/schemas/user-schema.sql');
  
  // Org database - use orgId not email
  const demoOrgDb = await createDatabase(`./databases/orgs/${orgId}.db`, './scripts/schemas/org-schema.sql');
  
  console.log('✅ Database files created\n');
  
  // Create system users
  console.log('👥 Creating system users...');
  
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const userHash = await bcrypt.hash(userPassword, 12);
  const orgHash = await bcrypt.hash(orgPassword, 12);
  
  // Insert users into system.db
  const insertUser = systemDb.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, timezone) 
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  insertUser.run(adminId, 'Admin User', 'tada@meatspace.lol', adminHash, 'admin', 'UTC');
  insertUser.run(userId, 'Demo User', 'tadauser@meatspace.lol', userHash, 'user', 'UTC');
  insertUser.run(orgUserId, 'Org User', 'tadorg@meatspace.lol', orgHash, 'user', 'UTC');
  
  // Create demo organization
  const insertOrg = systemDb.prepare(`
    INSERT INTO organizations (id, name, email, slug, tier, max_teams, max_users_per_team) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  insertOrg.run(orgId, 'Demo Organization', 'tadorg@meatspace.lol', 'demo-org', 'enterprise', 999, 999);
  
  // Add org user to organization
  const insertOrgMember = systemDb.prepare(`
    INSERT INTO organization_members (id, org_id, user_id, role) 
    VALUES (?, ?, ?, ?)
  `);
  
  insertOrgMember.run(uuidv7(), orgId, orgUserId, 'owner');
  
  // Insert system configuration defaults
  const insertConfig = systemDb.prepare(`
    INSERT INTO system_config (key, value, description) VALUES (?, ?, ?)
  `);
  
  const systemConfigs = [
    ['project_statuses', JSON.stringify(['active', 'on_hold', 'completed', 'archived', 'cancelled']), 'Default project status values'],
    ['project_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent', 'critical']), 'Default project priority values'],
    ['methodologies', JSON.stringify(['kanban', 'waterfall', 'custom']), 'Available project methodologies'],
    ['task_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent']), 'Default task priority values'],
    ['notification_types', JSON.stringify(['info', 'warning', 'success', 'error', 'announcement']), 'System notification types'],
    ['note_types', JSON.stringify(['update', 'status_change', 'assignment', 'due_date', 'milestone', 'general']), 'Available note types'],
    ['support_categories', JSON.stringify(['general', 'billing', 'technical', 'feature_request', 'bug_report', 'account']), 'Support ticket categories'],
    ['support_statuses', JSON.stringify(['open', 'in_progress', 'waiting_response', 'resolved', 'closed']), 'Support ticket statuses'],
    ['user_roles', JSON.stringify(['admin', 'user']), 'System user roles - DO NOT MODIFY'],
    ['org_tiers', JSON.stringify(['free', 'pro', 'enterprise']), 'Organization billing tiers - DO NOT MODIFY']
  ];
  
  systemConfigs.forEach(([key, value, description]) => {
    insertConfig.run(key, value, description);
  });
  
  console.log('✅ System users and configuration created\n');
  
  // Create demo projects and tasks
  console.log('📋 Creating demo projects...');
  
  // Demo user projects
  await createDemoUserData(demoUserDb);
  
  // Admin user projects  
  await createAdminDemoData(adminUserDb);
  
  // Organization projects
  await createOrgDemoData(demoOrgDb, orgUserId);
  
  console.log('✅ Demo projects created\n');
  
  // Update .env file
  console.log('⚙️  Updating .env file...');
  const envContent = `
# Generated by bootstrap script
ADMIN_EMAIL=tada@meatspace.lol
ADMIN_PASSWORD=${adminPassword}
DEMO_USER_EMAIL=tadauser@meatspace.lol  
DEMO_USER_PASSWORD=${userPassword}
ORG_USER_EMAIL=tadorg@meatspace.lol
ORG_USER_PASSWORD=${orgPassword}
`;
  
  fs.writeFileSync('.env.local', envContent.trim() + '\n');
  console.log('✅ .env.local updated\n');
  
  // Close all database connections
  systemDb.close();
  teamsDb.close();
  auditDb.close();
  adminUserDb.close();
  demoUserDb.close();
  demoOrgDb.close();
  
  console.log('🎉 Bootstrap complete!');
  console.log('\nLogin credentials written to .env.local');
  console.log('You can now start the application with: npm run dev');
}

async function createDemoUserData(db) {
  // Kanban project
  const kanbanProjectId = uuidv7();
  const insertProject = db.prepare(`
    INSERT INTO projects (id, name, description, color, methodology, status, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  const kanbanSettings = JSON.stringify({
    task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done', 'blocked'],
    default_status: 'to_do',
    max_task_depth: 3
  });

  insertProject.run(
    kanbanProjectId,
    'Mobile App MVP',
    'Build a minimal viable product for our mobile application with core features',
    '#10b981',
    'kanban', 
    'active',
    'high'
  );
  
  // Update project settings
  db.prepare('UPDATE projects SET settings = ? WHERE id = ?').run(kanbanSettings, kanbanProjectId);
  
  // Kanban tasks (hierarchical) - using kanban statuses
  const taskData = [
    { title: 'Frontend Development', parent: null, status: 'in_progress' },
    { title: 'User Authentication', parent: 'Frontend Development', status: 'done' },
    { title: 'Dashboard UI', parent: 'Frontend Development', status: 'in_progress' },
    { title: 'Profile Management', parent: 'Frontend Development', status: 'to_do' },
    
    { title: 'Backend API', parent: null, status: 'in_progress' },
    { title: 'User Endpoints', parent: 'Backend API', status: 'done' },
    { title: 'Data Validation', parent: 'Backend API', status: 'review' },
    { title: 'Error Handling', parent: 'Backend API', status: 'to_do' },
    
    { title: 'Testing & QA', parent: null, status: 'backlog' },
    { title: 'Unit Tests', parent: 'Testing & QA', status: 'to_do' },
    { title: 'Integration Tests', parent: 'Testing & QA', status: 'backlog' },
  ];
  
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, project_id, parent_id, title, status, priority, checklist, position)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const taskIds = new Map();
  
  taskData.forEach((task, index) => {
    const taskId = uuidv7();
    taskIds.set(task.title, taskId);
    
    const parentId = task.parent ? taskIds.get(task.parent) : null;
    const checklist = task.parent ? '[]' : JSON.stringify([
      { text: 'Initial setup and configuration', completed: true },
      { text: 'Core implementation', completed: false },
      { text: 'Testing and validation', completed: false }
    ]);
    
    insertTask.run(
      taskId,
      kanbanProjectId,
      parentId,
      task.title,
      task.status,
      'medium',
      checklist,
      index
    );
  });
  
  // Waterfall project
  const waterfallProjectId = uuidv7();
  const waterfallSettings = JSON.stringify({
    task_statuses: ['not_started', 'in_progress', 'completed', 'blocked', 'cancelled'],
    default_status: 'not_started',
    max_task_depth: 5,
    enforce_sequential: true
  });

  insertProject.run(
    waterfallProjectId,
    'Company Website Redesign', 
    'Complete redesign of company website with modern UI/UX and improved performance',
    '#3b82f6',
    'waterfall',
    'active', 
    'medium'
  );
  
  // Update waterfall project settings
  db.prepare('UPDATE projects SET settings = ? WHERE id = ?').run(waterfallSettings, waterfallProjectId);
  
  const waterfallTasks = [
    { title: 'Discovery & Planning', status: 'completed' },
    { title: 'Design Phase', status: 'in_progress' },
    { title: 'Development Phase', status: 'not_started' },
    { title: 'Testing & Launch', status: 'not_started' }
  ];
  
  waterfallTasks.forEach((task, index) => {
    const taskId = uuidv7();
    insertTask.run(
      taskId,
      waterfallProjectId,
      null,
      task.title,
      task.status,
      'high',
      JSON.stringify([
        { text: 'Stakeholder meetings', completed: task.status === 'completed' },
        { text: 'Documentation', completed: task.status === 'completed' },
        { text: 'Review and approval', completed: task.status === 'completed' }
      ]),
      index
    );
  });
  
  
}

async function createAdminDemoData(db) {
  const projectId = uuidv7();
  const insertProject = db.prepare(`
    INSERT INTO projects (id, name, description, color, methodology, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  const adminSettings = JSON.stringify({
    task_statuses: ['pending', 'in_progress', 'review_required', 'completed', 'deferred'],
    default_status: 'pending',
    max_task_depth: 2
  });
  
  insertProject.run(
    projectId,
    'System Administration',
    'Ongoing system maintenance and administrative tasks',
    '#ef4444',
    'kanban',
    'active'
  );
  
  // Update admin project settings
  db.prepare('UPDATE projects SET settings = ? WHERE id = ?').run(adminSettings, projectId);
  
  const tasks = [
    'Monitor system performance',
    'Review user accounts', 
    'Database backups',
    'Security updates'
  ];
  
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, project_id, title, status, priority, position)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  tasks.forEach((title, index) => {
    insertTask.run(uuidv7(), projectId, title, 'pending', 'medium', index);
  });
}

async function createOrgDemoData(db, orgUserId) {
  // Create org team
  const teamId = uuidv7();
  const insertTeam = db.prepare(`
    INSERT INTO org_teams (id, name, description, slug)
    VALUES (?, ?, ?, ?)
  `);
  
  insertTeam.run(teamId, 'Development Team', 'Main development team for organization projects', 'dev-team');
  
  // Create org project
  const projectId = uuidv7();
  const insertProject = db.prepare(`
    INSERT INTO org_projects (id, name, description, color, methodology, assigned_team_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  insertProject.run(
    projectId,
    'Enterprise Dashboard',
    'Comprehensive analytics dashboard for enterprise clients', 
    '#8b5cf6',
    'waterfall',
    teamId
  );
  
  // Create org tasks
  const tasks = [
    'Requirements gathering',
    'Architecture design', 
    'UI/UX mockups',
    'Backend implementation',
    'Frontend development',
    'Testing and deployment'
  ];
  
  const insertTask = db.prepare(`
    INSERT INTO org_tasks (id, project_id, assigned_user_id, title, status, position)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  tasks.forEach((title, index) => {
    insertTask.run(uuidv7(), projectId, orgUserId, title, index < 2 ? 'completed' : 'pending', index);
  });
}

// Run bootstrap
bootstrap().catch(console.error);