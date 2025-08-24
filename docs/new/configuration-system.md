# Configuration System

TADA uses a flexible configuration system that replaces hard-coded enums with configurable values stored in JSON. This allows organizations to customize statuses, priorities, and workflows without code changes.

## Overview

### Old Approach (Hard-coded)
```sql
-- Inflexible CHECK constraints
status TEXT CHECK (status IN ('pending', 'active', 'completed'))
```

### New Approach (Configurable)
```sql
-- Flexible with JSON configuration
status TEXT DEFAULT 'pending',  -- No CHECK constraint
settings TEXT DEFAULT '{}'      -- JSON configuration
```

## Configuration Layers

### 1. System Defaults (`system.db`)
Global defaults for all organizations and users.

```sql
CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value TEXT,                    -- JSON string
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Common System Configs**:
```json
{
  "task_statuses": ["pending", "in_progress", "review", "completed", "blocked"],
  "priorities": ["low", "medium", "high", "urgent"],
  "methodologies": ["kanban", "waterfall", "custom"],
  "project_statuses": ["active", "on_hold", "completed", "archived"],
  "notification_types": ["info", "warning", "success", "error"]
}
```

### 2. Organization Settings (`orgs/{orgId}.db`)
Organization-specific overrides and additions.

```sql
CREATE TABLE org_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Example Organization Config**:
```json
{
  "task_statuses": ["intake", "triage", "assigned", "development", "testing", "deployed", "closed"],
  "priorities": ["p1", "p2", "p3", "p4"],
  "custom_fields": {
    "severity": ["low", "medium", "high", "critical"],
    "client_tier": ["standard", "premium", "enterprise"]
  }
}
```

### 3. Project Settings
Project-specific customizations stored in project.settings JSON field.

```json
{
  "task_statuses": ["not_started", "in_progress", "completed", "blocked", "cancelled"],
  "default_status": "not_started",
  "max_task_depth": 5,
  "methodology": "waterfall",
  "enforce_sequential": true,
  "approval_required": ["testing", "production"],
  "auto_transitions": {
    "development": "testing",
    "testing": "completed"
  }
}
```

## Configuration Resolution

### Hierarchy (Most Specific Wins)
1. **Project Settings** (highest priority)
2. **Organization Settings** 
3. **System Defaults** (fallback)

### Resolution Algorithm
```javascript
function resolveConfig(key, projectId = null, orgId = null) {
  // 1. Check project settings
  if (projectId) {
    const projectSettings = getProjectSettings(projectId);
    if (projectSettings[key]) return projectSettings[key];
  }
  
  // 2. Check organization settings  
  if (orgId) {
    const orgSettings = getOrgSettings(orgId);
    if (orgSettings[key]) return orgSettings[key];
  }
  
  // 3. Fall back to system defaults
  return getSystemConfig(key);
}
```

## Configuration Types

### Enum Configurations
Simple arrays of allowed values.

```json
{
  "task_statuses": ["pending", "in_progress", "completed"],
  "priorities": ["low", "medium", "high"],
  "categories": ["bug", "feature", "enhancement"]
}
```

### Complex Configurations
Objects with additional metadata.

```json
{
  "task_statuses": {
    "pending": { "color": "#6b7280", "order": 0, "category": "todo" },
    "in_progress": { "color": "#3b82f6", "order": 1, "category": "active" },
    "completed": { "color": "#10b981", "order": 2, "category": "done" }
  }
}
```

### Workflow Configurations
Rules and transitions between states.

```json
{
  "workflow_rules": {
    "transitions": {
      "pending": ["in_progress", "cancelled"],
      "in_progress": ["completed", "blocked", "pending"],
      "completed": [],
      "blocked": ["in_progress", "pending"]
    },
    "required_fields": {
      "in_progress": ["assigned_user_id"],
      "completed": ["completion_notes"]
    },
    "auto_actions": {
      "completed": ["update_parent_progress", "notify_stakeholders"]
    }
  }
}
```

## Bootstrap Defaults

### System Configuration Bootstrap
```javascript
const systemConfigs = [
  ['project_statuses', JSON.stringify(['active', 'on_hold', 'completed', 'archived', 'cancelled']), 'Default project status values'],
  ['project_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent', 'critical']), 'Default project priority values'],
  ['methodologies', JSON.stringify(['kanban', 'waterfall', 'custom']), 'Available project methodologies'],
  ['task_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent']), 'Default task priority values'],
  ['notification_types', JSON.stringify(['info', 'warning', 'success', 'error', 'announcement']), 'System notification types'],
  ['note_types', JSON.stringify(['update', 'status_change', 'assignment', 'due_date', 'milestone', 'general']), 'Available note types'],
  ['support_categories', JSON.stringify(['general', 'billing', 'technical', 'feature_request', 'bug_report', 'account']), 'Support ticket categories'],
  ['support_priorities', JSON.stringify(['low', 'medium', 'high', 'urgent', 'critical']), 'Support ticket priorities'],
  ['webhook_events', JSON.stringify(['task_created', 'task_updated', 'task_completed', 'project_created', 'project_updated']), 'Available webhook events']
];
```

### Methodology-Specific Defaults
```javascript
// Kanban methodology defaults
const kanbanSettings = {
  task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done'],
  default_status: 'backlog',
  max_task_depth: 3,
  wip_limits: {
    in_progress: 3,
    review: 2
  }
};

// Waterfall methodology defaults  
const waterfallSettings = {
  task_statuses: ['not_started', 'in_progress', 'completed', 'blocked', 'cancelled'],
  default_status: 'not_started',
  max_task_depth: 5,
  enforce_sequential: true,
  require_phase_completion: true
};
```

## API Integration

### Get Configuration
```javascript
GET /api/config/{key}?project_id={id}&org_id={id}

// Response
{
  "key": "task_statuses",
  "value": ["pending", "in_progress", "completed"],
  "source": "project", // project | organization | system
  "resolved_at": "2024-01-15T10:30:00Z"
}
```

### Update Configuration
```javascript
PUT /api/config/{key}
{
  "value": ["custom1", "custom2", "custom3"],
  "scope": "project", // project | organization | system
  "project_id": "proj-123" // required for project scope
}
```

### Validate Configuration
```javascript
POST /api/config/validate
{
  "config": {
    "task_statuses": ["new_status"],
    "workflow_rules": {...}
  },
  "existing_data": true // Check against existing tasks
}

// Response
{
  "valid": false,
  "errors": [
    {
      "field": "task_statuses",
      "message": "Status 'old_status' is in use by 15 tasks",
      "affected_records": 15
    }
  ]
}
```

## Migration and Validation

### Configuration Changes
When updating configurations that affect existing data:

1. **Validation**: Check existing records for incompatible values
2. **Migration Plan**: Generate migration steps for affected records
3. **User Confirmation**: Present migration plan to user
4. **Migration**: Update existing records with new values
5. **Audit**: Log all changes for rollback capability

### Example Migration
```javascript
// User wants to rename status "pending" to "todo"
const migration = {
  action: "rename_status",
  old_value: "pending", 
  new_value: "todo",
  affected_tables: ["tasks", "projects"],
  affected_records: 47,
  sql_operations: [
    "UPDATE tasks SET status = 'todo' WHERE status = 'pending'",
    "UPDATE projects SET status = 'todo' WHERE status = 'pending'"
  ]
};
```

### Rollback Capability
All configuration changes are logged in audit tables:
```sql
CREATE TABLE config_audit (
  id TEXT PRIMARY KEY,
  config_key TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_by_user_id TEXT NOT NULL,
  scope TEXT NOT NULL, -- system | organization | project
  scope_id TEXT, -- org_id or project_id
  change_reason TEXT,
  migration_summary TEXT, -- JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## UI Integration

### Configuration Management Interface
- **System Admin**: Can modify system defaults
- **Organization Admin**: Can override org settings
- **Project Manager**: Can customize project settings

### Dynamic Form Generation
Forms dynamically generate based on resolved configuration:
```javascript
const statuses = resolveConfig('task_statuses', projectId, orgId);
// Generates dropdown with: ["pending", "in_progress", "completed"]

const priorities = resolveConfig('task_priorities', projectId, orgId);
// Generates dropdown with: ["low", "medium", "high", "urgent"]
```

### Real-time Updates
Configuration changes propagate in real-time:
- WebSocket notifications to active users
- Cache invalidation across application
- UI refresh for affected components
- Background migration of existing data

## Performance Considerations

### Caching Strategy
- **Application Cache**: Resolved configurations cached in memory
- **Database Cache**: Frequently accessed configs cached
- **CDN Cache**: Static configuration schemas cached at edge

### Cache Invalidation
```javascript
// Cache keys
const cacheKeys = [
  `config:system:${key}`,
  `config:org:${orgId}:${key}`,
  `config:project:${projectId}:${key}`,
  `resolved:${projectId}:${orgId}:${key}`
];

// Invalidate on update
invalidateCacheKeys(cacheKeys);
```

### Query Optimization
```sql
-- Optimized config resolution query
WITH config_resolution AS (
  SELECT 
    key, value, 'project' as source, 1 as priority
  FROM projects 
  WHERE id = ? AND JSON_EXTRACT(settings, '$.' || ?) IS NOT NULL
  
  UNION ALL
  
  SELECT 
    key, value, 'organization' as source, 2 as priority
  FROM org_settings 
  WHERE key = ?
  
  UNION ALL
  
  SELECT 
    key, value, 'system' as source, 3 as priority  
  FROM system_config
  WHERE key = ?
)
SELECT key, value, source
FROM config_resolution 
ORDER BY priority
LIMIT 1;
```