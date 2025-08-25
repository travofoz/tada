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
  const { createUser } = await import('../lib/auth.js');
  return { createUser };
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

/**
 * Create demo data for a user database
 */
async function createUserDemoData(db, userName) {
  const now = new Date().toISOString();
  
  // Create board project (Kanban-style)
  const boardProjectId = uuidv7();
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, is_project, methodology, color, position, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  insertTask.run(
    boardProjectId,
    `${userName}'s Task Board`,
    'Kanban-style board for organizing daily tasks and ongoing work',
    'in_progress',
    'high',
    1,
    'board',
    '#3b82f6',
    0,
    now,
    now
  );
  
  // Add tasks to board project
  const boardTasks = [
    { title: 'Review project requirements', status: 'pending', priority: 'medium' },
    { title: 'Update task documentation', status: 'in_progress', priority: 'high' },
    { title: 'Test new features', status: 'completed', priority: 'low' },
    { title: 'Plan next sprint', status: 'pending', priority: 'medium' }
  ];
  
  boardTasks.forEach((task, index) => {
    const taskId = uuidv7();
    const taskInsert = db.prepare(`
      INSERT INTO tasks (id, parent_id, title, status, priority, is_project, position, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    taskInsert.run(taskId, boardProjectId, task.title, task.status, task.priority, 0, index, now, now);
  });
  
  // Create waterfall project
  const waterfallProjectId = uuidv7();
  insertTask.run(
    waterfallProjectId,
    `${userName}'s Product Launch`,
    'Waterfall methodology project with sequential phases',
    'in_progress',
    'medium',
    1,
    'waterfall',
    '#10b981',
    1,
    now,
    now
  );
  
  // Add waterfall phases as tasks
  const waterfallTasks = [
    { title: 'Requirements Analysis', status: 'completed', priority: 'high' },
    { title: 'Design & Architecture', status: 'completed', priority: 'high' },
    { title: 'Implementation', status: 'in_progress', priority: 'high' },
    { title: 'Testing & QA', status: 'pending', priority: 'medium' },
    { title: 'Deployment', status: 'pending', priority: 'low' }
  ];
  
  waterfallTasks.forEach((task, index) => {
    const taskId = uuidv7();
    const taskInsert = db.prepare(`
      INSERT INTO tasks (id, parent_id, title, status, priority, is_project, position, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    taskInsert.run(taskId, waterfallProjectId, task.title, task.status, task.priority, 0, index, now, now);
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
  
  const generatePassword = () => wordLists.map(words => words[Math.floor(Math.random() * words.length)]).join(' ');
  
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
  
  // Create users directly in system.db
  console.log('👥 Creating users in system database...');
  
  // Create users table if it doesn't exist
  systemDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  const insertUser = systemDb.prepare(`
    INSERT OR REPLACE INTO users (id, name, email, password_hash, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  const now = new Date().toISOString();
  
  try {
    // Create admin user
    const adminHash = await bcrypt.hash(adminPassword, 12);
    const adminUserId = uuidv7();
    insertUser.run(adminUserId, 'Admin User', 'admin@tada', adminHash, 'admin', now, now);
    console.log('✅ Admin user created: admin@tada');
    
    // Create demo user
    const userHash = await bcrypt.hash(userPassword, 12);
    const demoUserId = uuidv7();
    insertUser.run(demoUserId, 'Demo User', 'user@tada', userHash, 'user', now, now);
    console.log('✅ Demo user created: user@tada');
    
    // Create org user
    const orgHash = await bcrypt.hash(orgPassword, 12);
    const orgUserId = uuidv7();
    insertUser.run(orgUserId, 'Org User', 'org@tada', orgHash, 'user', now, now);
    console.log('✅ Org user created: org@tada');
    
    // Create user databases with demo data
    console.log('\n📊 Creating user databases with demo data...');
    
    // Admin user database
    const adminUserDb = await createDatabase(`./${adminUserId}.db`, './scripts/schemas/user-schema.sql');
    await createUserDemoData(adminUserDb, 'Admin User');
    console.log('✅ Admin user database created with demo data');
    
    // Demo user database  
    const demoUserDb = await createDatabase(`./${demoUserId}.db`, './scripts/schemas/user-schema.sql');
    await createUserDemoData(demoUserDb, 'Demo User');
    console.log('✅ Demo user database created with demo data');
    
    // Org user database
    const orgUserDb = await createDatabase(`./${orgUserId}.db`, './scripts/schemas/user-schema.sql');
    await createUserDemoData(orgUserDb, 'Org User');
    console.log('✅ Org user database created with demo data');
    
    // Create demo organization and org database
    const orgId = uuidv7();
    const insertOrg = systemDb.prepare(`
      INSERT INTO organizations (id, name, email, slug, tier, max_teams, max_users_per_team) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertOrg.run(orgId, 'Demo Organization', 'org@tada', 'demo-org', 'enterprise', 999, 999);
    
    // Add org user to organization
    const insertOrgMember = systemDb.prepare(`
      INSERT INTO organization_members (id, org_id, user_id, role) 
      VALUES (?, ?, ?, ?)
    `);
    
    insertOrgMember.run(uuidv7(), orgId, orgUserId, 'owner');
    
    // Create org database
    const demoOrgDb = await createDatabase(`./databases/orgs/${orgId}.db`, './scripts/schemas/org-schema.sql');
    await createOrgDemoData(demoOrgDb, orgUserId);
    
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
      ['board_templates', JSON.stringify({
        kanban: {
          name: 'Kanban (Continuous Flow)',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          default_status: 'backlog',
          wip_limits: { ready: 5, in_progress: 3, review: 2 },
          workflow_type: 'pull',
          time_boxing: 0,
          allow_multiple_active: true,
          show_cycle_time: true,
          show_lead_time: true,
          enforce_wip_limits: true
        },
        scrum: {
          name: 'Scrum (Sprint-Based)',
          task_statuses: ['product_backlog', 'sprint_backlog', 'in_progress', 'review', 'done'],
          default_status: 'product_backlog', 
          wip_limits: {},
          workflow_type: 'sprint',
          sprint_length: 14,
          time_boxing: true,
          allow_multiple_active: 0,
          show_story_points: true,
          show_burndown: true,
          enforce_sprint_capacity: true
        },
        simple: {
          name: 'Simple (To Do → Done)',
          task_statuses: ['to_do', 'in_progress', 'done'],
          default_status: 'to_do',
          wip_limits: { in_progress: 5 },
          workflow_type: 'simple',
          time_boxing: 0,
          allow_multiple_active: true,
          show_assignee: true,
          show_due_dates: true
        },
        hybrid: {
          name: 'Hybrid (Flexible Default)',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          default_status: 'backlog',
          wip_limits: { 
            ready: 10,      // Allow good queue of ready work
            in_progress: 5, // More permissive than strict Kanban
            review: 3       // Allow reasonable review queue
          },
          workflow_type: 'hybrid',
          time_boxing: 0,
          allow_multiple_active: true,
          enforce_wip_limits: 0,    // Warn but don't block
          show_cycle_time: true,
          show_assignee: true,
          show_due_dates: true,
          show_estimates: true,
          stage_time_limits: {
            ready: 7,       // Max 7 days in ready
            in_progress: 14, // Max 2 weeks in progress
            review: 3       // Max 3 days in review
          },
          auto_alerts: true,
          skip_allowed: ['review'],     // Allow skipping review for simple tasks
          progression_rules: 'flexible'
        },
        custom: {
          name: 'Custom (Fully Configurable)',
          task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done'],
          default_status: 'to_do',
          wip_limits: {},
          workflow_type: 'custom',
          time_boxing: 0,
          allow_multiple_active: true,
          configurable: true
        }
      }), 'Board methodology templates with different workflow rules'],
      ['workflow_rules', JSON.stringify({
        kanban_rules: {
          wip_limits_enforced: true,
          pull_system: true,
          continuous_delivery: true,
          limit_multitasking: true,
          measure_cycle_time: true
        },
        scrum_rules: {
          sprint_based: true,
          sprint_planning: true,
          daily_standups: true,
          sprint_review: true,
          retrospectives: true,
          story_point_estimation: true,
          velocity_tracking: true,
          no_mid_sprint_changes: true
        },
        hybrid_options: {
          custom_wip_limits: true,
          flexible_columns: true,
          optional_sprints: true,
          configurable_metrics: true,
          mixed_estimation_methods: true,
          adaptive_workflow: true
        }
      }), 'Workflow rule definitions for different board methodologies'],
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
    
    console.log('✅ System configuration created');
    
    // Insert system templates into config_templates table
    console.log('📋 Creating system templates...');
    const insertTemplate = systemDb.prepare(`
      INSERT INTO config_templates (id, name, type, config_json, description, category, is_system_default, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const systemTemplates = [
      {
        id: uuidv7(),
        name: 'TADA Hybrid (Default)',
        type: 'board_config',
        config_json: JSON.stringify({
          name: 'TADA Hybrid',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          default_status: 'backlog',
          wip_limits: { ready: 10, in_progress: 5, review: 3 },
          enforce_wip_limits: 0,
          allow_multiple_active: true,
          stage_time_limits: { ready: 7, in_progress: 14, review: 3 },
          auto_alerts: true,
          skip_allowed: ['review'],
          show_cycle_time: true,
          show_assignee: true,
          show_due_dates: true,
          show_estimates: true,
          workflow_type: 'hybrid',
          progression_rules: 'flexible'
        }),
        description: 'Flexible hybrid methodology combining Kanban flow with optional structure. More permissive WIP limits and allows skipping review for simple tasks.',
        category: 'system'
      },
      {
        id: uuidv7(),
        name: 'Strict Kanban',
        type: 'board_config', 
        config_json: JSON.stringify({
          name: 'Strict Kanban',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          default_status: 'backlog',
          wip_limits: { ready: 5, in_progress: 3, review: 2 },
          enforce_wip_limits: true,
          allow_multiple_active: 0,
          pull_system: true,
          continuous_delivery: true,
          show_cycle_time: true,
          show_lead_time: true,
          auto_alerts: true,
          workflow_type: 'kanban',
          limit_multitasking: true,
          measure_cycle_time: true
        }),
        description: 'Pure Kanban methodology with strict WIP limits, pull system, and continuous delivery focus.',
        category: 'system'
      },
      {
        id: uuidv7(),
        name: 'Strict Scrum',
        type: 'board_config',
        config_json: JSON.stringify({
          name: 'Strict Scrum',
          task_statuses: ['product_backlog', 'sprint_backlog', 'in_progress', 'review', 'done'],
          default_status: 'product_backlog',
          sprint_length: 14,
          time_boxing: true,
          allow_multiple_active: 0,
          story_point_estimation: true,
          velocity_tracking: true,
          no_mid_sprint_changes: true,
          show_burndown: true,
          workflow_type: 'scrum',
          sprint_planning: true,
          daily_standups: true,
          sprint_review: true,
          retrospectives: true
        }),
        description: 'Traditional Scrum methodology with sprint-based workflow, story points, and velocity tracking.',
        category: 'system'
      },
      {
        id: uuidv7(),
        name: 'Simple Board',
        type: 'board_config',
        config_json: JSON.stringify({
          name: 'Simple Board',
          task_statuses: ['to_do', 'in_progress', 'done'],
          default_status: 'to_do',
          wip_limits: { in_progress: 5 },
          enforce_wip_limits: 0,
          allow_multiple_active: true,
          show_assignee: true,
          show_due_dates: true,
          workflow_type: 'simple',
          time_boxing: false
        }),
        description: 'Minimal three-column board for simple task management. Perfect for small projects or teams new to structured workflows.',
        category: 'system'
      },
      {
        id: uuidv7(),
        name: 'Waterfall Default',
        type: 'waterfall_config',
        config_json: JSON.stringify({
          name: 'Waterfall Default',
          task_statuses: ['not_started', 'in_progress', 'completed'],
          default_status: 'not_started',
          show_phases: true,
          show_dependencies: true,
          show_timeline: true,
          enforce_sequential: 0,
          phase_gates: 0,
          milestone_tracking: true,
          gantt_view: true
        }),
        description: 'Traditional waterfall methodology for projects with clear phases and dependencies. Suitable for projects with defined completion.',
        category: 'system'
      }
    ];
    
    systemTemplates.forEach(template => {
      try {
        insertTemplate.run(
          template.id,
          template.name,
          template.type,
          template.config_json,
          template.description,
          template.category,
          1, // is_system_default
          new Date().toISOString(),
          new Date().toISOString()
        );
      } catch (error) {
        if (!error.message.includes('UNIQUE constraint failed')) {
          throw error;
        }
      }
    });
    
    console.log('✅ System templates created\n');
    
    // Update .env file
    console.log('⚙️  Updating .env file...');
    const envContent = `
# Generated by bootstrap script
ADMIN_EMAIL=admin@tada
ADMIN_PASSWORD=${adminPassword}
DEMO_USER_EMAIL=user@tada
DEMO_USER_PASSWORD=${userPassword}
ORG_USER_EMAIL=org@tada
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