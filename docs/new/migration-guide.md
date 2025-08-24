# Migration Guide: From Old Architecture to Multi-Database System

This guide covers the migration from TADA's original single-database architecture to the new multi-database system with hierarchical tasks.

## Migration Overview

### What's Changing
- **Single database** → **Multi-database architecture** (system, teams, users, orgs)
- **Todos + Lists** → **Hierarchical tasks**
- **Hard-coded enums** → **Configurable statuses and priorities**
- **Simple project structure** → **Methodology-based projects** (kanban, waterfall, custom)

### Data Preservation
- All existing data is preserved during migration
- Complete audit trail of all changes
- Rollback capability for migration steps
- User accounts and authentication unchanged

## Migration Process

### Phase 1: Backup and Preparation
1. **Full database backup**
2. **Export existing data** to JSON format
3. **Validate data integrity** before migration
4. **Create migration rollback plan**

### Phase 2: Schema Migration
1. **Create new database structure**
2. **Bootstrap system configuration**
3. **Migrate user accounts** to `system.db`
4. **Create individual user databases**

### Phase 3: Data Migration
1. **Migrate projects** to appropriate databases
2. **Convert lists to parent tasks**
3. **Convert todos to child tasks**
4. **Migrate time tracking data**
5. **Preserve file attachments**

### Phase 4: Configuration Migration
1. **Convert hard-coded statuses** to configurable enums
2. **Apply methodology templates** based on project types
3. **Migrate custom project settings**
4. **Update user preferences**

## Detailed Migration Steps

### 1. User Account Migration
```sql
-- Source: Original database
SELECT id, name, email, password_hash, role, created_at FROM users;

-- Target: system.db users table
INSERT INTO users (id, name, email, password_hash, role, is_active, created_at)
VALUES (?, ?, ?, ?, ?, TRUE, ?);
```

### 2. Project Migration
```sql
-- Determine target database based on ownership
CASE 
  WHEN team_id IS NULL THEN 'users/' || owner_user_id || '.db'
  WHEN organization_id IS NOT NULL THEN 'orgs/' || organization_id || '.db'
  ELSE 'teams.db'
END
```

### 3. List → Task Conversion
```sql
-- Old structure
lists: { id, name, project_id, position }
todos: { id, list_id, title, completed, position }

-- New structure  
tasks: { id, project_id, parent_id, title, status, position }

-- Migration logic
1. Create parent task from each list
2. Create child tasks from todos in that list
3. Set parent_id to reference the list-task
4. Convert completed boolean to status enum
```

### 4. Status Migration
```javascript
// Status mapping
const statusMigration = {
  // Boolean completed to enum status
  completed: {
    true: 'completed',
    false: 'pending'
  },
  
  // Custom status migration per project
  project_specific: {
    'proj-123': {
      'open': 'pending',
      'working': 'in_progress', 
      'done': 'completed'
    }
  }
};
```

## Migration Scripts

### Full Migration Script
```javascript
#!/usr/bin/env node
const fs = require('fs');
const Database = require('better-sqlite3');
const { uuidv7 } = require('uuidv7');

async function migrate() {
  console.log('🚀 Starting TADA migration...\n');
  
  // 1. Backup original database
  await backupOriginalDatabase();
  
  // 2. Create new database structure
  await createNewDatabases();
  
  // 3. Migrate users and organizations
  await migrateSystemData();
  
  // 4. Migrate projects and tasks
  await migrateProjectData();
  
  // 5. Migrate time tracking and files
  await migrateAuxiliaryData();
  
  // 6. Validate migration
  await validateMigration();
  
  console.log('✅ Migration completed successfully!');
}
```

### Rollback Script
```javascript
async function rollback(migrationPoint) {
  console.log(`🔄 Rolling back to: ${migrationPoint}`);
  
  // 1. Stop all application processes
  await stopApplication();
  
  // 2. Restore database backup
  await restoreDatabase(migrationPoint);
  
  // 3. Clear migration artifacts  
  await cleanupMigration();
  
  // 4. Restart application
  await startApplication();
  
  console.log('✅ Rollback completed');
}
```

## Data Validation

### Pre-Migration Validation
```sql
-- Check for orphaned records
SELECT 'todos without lists' as issue, COUNT(*) as count
FROM todos t LEFT JOIN lists l ON t.list_id = l.id
WHERE l.id IS NULL;

-- Check for invalid foreign keys
SELECT 'projects without owners' as issue, COUNT(*) as count  
FROM projects p LEFT JOIN users u ON p.owner_user_id = u.id
WHERE u.id IS NULL;
```

### Post-Migration Validation
```sql
-- Verify all lists became parent tasks
SELECT 
  COUNT(DISTINCT l.id) as original_lists,
  COUNT(DISTINCT t.id) as migrated_parent_tasks
FROM legacy_lists l
LEFT JOIN tasks t ON l.id = t.id AND t.parent_id IS NULL;

-- Verify all todos became child tasks  
SELECT
  COUNT(DISTINCT td.id) as original_todos,
  COUNT(DISTINCT t.id) as migrated_child_tasks
FROM legacy_todos td
LEFT JOIN tasks t ON td.id = t.id AND t.parent_id IS NOT NULL;
```

## Testing Migration

### Test Plan
1. **Unit Tests**: Individual migration functions
2. **Integration Tests**: End-to-end migration workflow
3. **Performance Tests**: Migration speed with large datasets
4. **Rollback Tests**: Verify rollback procedures work

### Test Data Sets
```javascript
const testScenarios = [
  'small_dataset',      // < 100 projects, < 1000 tasks
  'medium_dataset',     // < 1000 projects, < 10000 tasks  
  'large_dataset',      // > 1000 projects, > 10000 tasks
  'complex_hierarchy',  // Deep nesting, complex relationships
  'edge_cases'          // Orphaned data, invalid references
];
```

## Performance Considerations

### Migration Speed
- **Batch processing**: Process records in batches of 1000
- **Parallel processing**: Migrate independent datasets concurrently  
- **Progress tracking**: Real-time progress updates
- **Error recovery**: Continue processing after non-fatal errors

### Downtime Minimization
1. **Read-only mode**: Application remains accessible for viewing
2. **Progressive migration**: Migrate data incrementally
3. **Live sync**: Keep new system synchronized during migration
4. **Atomic cutover**: Single step to switch to new system

## Post-Migration Tasks

### Cleanup
1. **Archive old database** (don't delete immediately)
2. **Remove migration artifacts**
3. **Update application configuration**
4. **Clear application caches**

### Validation
1. **Data integrity checks**
2. **Performance benchmarks** 
3. **User acceptance testing**
4. **Monitor error logs**

### Communication
1. **User notification** of completion
2. **Training on new features**
3. **Documentation updates**
4. **Support team briefing**

## Troubleshooting

### Common Issues

#### Migration Fails Mid-Process
```bash
# Check migration log
tail -f migration.log

# Resume from checkpoint
npm run migrate:resume --checkpoint=projects_migrated

# Full rollback if needed
npm run migrate:rollback --to=backup_2024_01_15
```

#### Data Integrity Issues
```sql
-- Find missing references
SELECT 'Missing parent tasks' as issue, COUNT(*) as count
FROM tasks WHERE parent_id NOT IN (SELECT id FROM tasks WHERE parent_id IS NULL);

-- Fix orphaned tasks
UPDATE tasks SET parent_id = NULL 
WHERE parent_id NOT IN (SELECT id FROM tasks WHERE parent_id IS NULL);
```

#### Performance Issues
```javascript
// Optimize migration batch size
const BATCH_SIZE = process.env.MIGRATION_BATCH_SIZE || 500;

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
```

## Support and Recovery

### Emergency Procedures
1. **Stop migration** if critical issues detected
2. **Preserve logs** and error traces
3. **Contact support** with migration ID and error details
4. **Prepare rollback** if required by support team

### Post-Migration Support
- **7-day monitoring period** with enhanced support
- **Daily data integrity checks** 
- **Performance monitoring** and optimization
- **User training** and onboarding assistance