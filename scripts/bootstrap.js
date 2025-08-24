#!/usr/bin/env node

/**
 * Bootstrap script for fresh TADA installation
 * Creates multi-database structure with demo accounts using userService
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { uuidv7 } = require('uuidv7');

// Import ES modules
async function importUserService() {
  const { userService } = await import('../lib/services/users.js');
  return userService;
}

/**
 * Create database file with schema
 */
async function createDatabase(dbPath, schemaPath) {
  // Ensure directory exists
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  console.log(`Creating database: ${dbPath}`);
  const db = new Database(dbPath);
  
  // Configure SQLite
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  
  // Load schema
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    try {
      db.exec(schema);
    } catch (error) {
      if (!error.message.includes('already exists')) {
        console.error(`Schema error for ${schemaPath}:`, error.message);
        throw error;
      }
    }
  }
  
  return db;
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
    INSERT INTO org_tasks (id, project_id, title, status, priority, position)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  tasks.forEach((title, index) => {
    insertTask.run(uuidv7(), projectId, title, 'not_started', 'medium', index);
  });
}

async function bootstrap() {
  console.log('🚀 Starting TADA bootstrap process...\n');
  
  // Generate random passwords
  const wordLists = [
    ['forest', 'ocean', 'mountain', 'river', 'desert', 'valley', 'meadow', 'lake', 'stream', 'canyon'],
    ['eagle', 'tiger', 'wolf', 'bear', 'deer', 'hawk', 'fox', 'lion', 'shark', 'dragon'],
    ['palace', 'castle', 'tower', 'bridge', 'garden', 'village', 'temple', 'lighthouse', 'cottage', 'fortress'],
    ['apple', 'cherry', 'banana', 'grape', 'orange', 'peach', 'plum', 'berry', 'lemon', 'mango']
  ];
  
  const generatePassword = () => wordLists.map(words => words[Math.floor(Math.random() * words.length)]).join('-');
  
  const adminPassword = generatePassword();
  const userPassword = generatePassword();
  const orgPassword = generatePassword();
  
  console.log('Generated passwords:');
  console.log(`  Admin: ${adminPassword}`);
  console.log(`  User:  ${userPassword}`);
  console.log(`  Org:   ${orgPassword}\n`);
  
  // Create databases first (without users)
  console.log('📁 Creating database files...');
  const systemDb = await createDatabase('./databases/system.db', './scripts/schemas/system-schema.sql');
  const teamsDb = await createDatabase('./databases/teams.db', './scripts/schemas/teams-schema.sql');
  const auditDb = await createDatabase('./databases/teams-audit.db', './scripts/schemas/teams-audit-schema.sql');
  
  console.log('✅ Database files created\n');
  
  // Import userService
  console.log('👥 Creating users with userService...');
  const userService = await importUserService();
  
  try {
    // Create admin user
    const adminUser = await userService.createUser({
      name: 'Admin User',
      email: 'tada@meatspace.lol', 
      password: adminPassword,
      role: 'admin'
    });
    console.log('✅ Admin user created:', adminUser.email);
    
    // Create demo user
    const demoUser = await userService.createUser({
      name: 'Demo User',
      email: 'tadauser@meatspace.lol',
      password: userPassword,
      role: 'user'
    });
    console.log('✅ Demo user created:', demoUser.email);
    
    // Create org user
    const orgUser = await userService.createUser({
      name: 'Org User', 
      email: 'tadorg@meatspace.lol',
      password: orgPassword,
      role: 'user'
    });
    console.log('✅ Org user created:', orgUser.email);
    
    // Create demo organization and org database
    const orgId = uuidv7();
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
    
    insertOrgMember.run(uuidv7(), orgId, orgUser.id, 'owner');
    
    // Create org database
    const demoOrgDb = await createDatabase(`./databases/orgs/${orgId}.db`, './scripts/schemas/org-schema.sql');
    await createOrgDemoData(demoOrgDb, orgUser.id);
    
    // Insert system configuration defaults
    const insertConfig = systemDb.prepare(`
      INSERT INTO system_config (key, value, description) VALUES (?, ?, ?)
    `);
    
    const systemConfigs = [
      ['project_statuses', JSON.stringify(['active', 'on_hold', 'completed', 'archived', 'cancelled']), 'Default project status values'],
      ['project_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent', 'critical']), 'Default project priority values'],
      ['methodologies', JSON.stringify(['board', 'waterfall', 'custom']), 'Available project methodologies'],
      ['task_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent']), 'Default task priority values'],
      ['task_statuses_board', JSON.stringify(['backlog', 'to_do', 'in_progress', 'review', 'done', 'blocked']), 'Default task statuses for board methodology'],
      ['task_statuses_waterfall', JSON.stringify(['not_started', 'in_progress', 'completed', 'cancelled']), 'Default task statuses for waterfall methodology'],
      ['board_config_defaults', JSON.stringify({
        task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done'],
        default_status: 'to_do',
        wip_limits: { in_progress: 3, review: 2 },
        allow_multiple_active: true,
        show_assignee: true,
        show_due_dates: true,
        show_estimates: true
      }), 'Default board view configuration settings'],
      ['waterfall_config_defaults', JSON.stringify({
        task_statuses: ['not_started', 'in_progress', 'completed'],
        default_status: 'not_started',
        show_phases: true,
        show_dependencies: true,
        show_timeline: true,
        enforce_sequential: false
      }), 'Default waterfall methodology configuration settings'],
      ['notification_types', JSON.stringify(['info', 'warning', 'success', 'error', 'announcement']), 'System notification types'],
      ['note_types', JSON.stringify(['update', 'status_change', 'assignment', 'due_date', 'milestone', 'general']), 'Available note types'],
      ['support_categories', JSON.stringify(['general', 'billing', 'technical', 'feature_request', 'bug_report', 'account']), 'Support ticket categories'],
      ['support_statuses', JSON.stringify(['open', 'in_progress', 'waiting_response', 'resolved', 'closed']), 'Support ticket statuses'],
      ['user_roles', JSON.stringify(['admin', 'user']), 'System user roles - DO NOT MODIFY'],
      ['org_tiers', JSON.stringify(['free', 'pro', 'enterprise']), 'Organization billing tiers - DO NOT MODIFY']
    ];
    
    systemConfigs.forEach(([key, value, description]) => {
      try {
        insertConfig.run(key, value, description);
      } catch (error) {
        if (!error.message.includes('UNIQUE constraint failed')) {
          throw error;
        }
      }
    });
    
    console.log('✅ System configuration created\n');
    
    // Update .env file
    console.log('⚙️  Updating .env file...');
    const envContent = `
# Generated by bootstrap script
ADMIN_EMAIL=${adminUser.email}
ADMIN_PASSWORD=${adminPassword}
DEMO_USER_EMAIL=${demoUser.email}
DEMO_USER_PASSWORD=${userPassword}
ORG_USER_EMAIL=${orgUser.email}
ORG_USER_PASSWORD=${orgPassword}
`;
    
    fs.writeFileSync('.env.local', envContent.trim());
    console.log('✅ .env.local updated\n');
    
    console.log('🎉 Bootstrap complete!\n');
    console.log('Login credentials written to .env.local');
    console.log('You can now start the application with: npm run dev\n');
    
  } catch (error) {
    console.error('❌ Bootstrap failed:', error.message);
    process.exit(1);
  }
  
  // Close databases
  systemDb.close();
  teamsDb.close();
  auditDb.close();
}

// Run bootstrap
bootstrap().catch(error => {
  console.error('Bootstrap error:', error);
  process.exit(1);
});