# Database Schema Reference

Complete schema documentation for all TADA databases.

## System Database (`system.db`)

### Core Tables

#### `users`
User authentication and basic profile information.
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,              -- UUIDv7
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user',         -- 'admin' | 'user'
  is_active BOOLEAN DEFAULT TRUE,
  timezone TEXT DEFAULT 'UTC',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### `organizations`
Paid entities that can own multiple teams.
```sql
CREATE TABLE organizations (
  id TEXT PRIMARY KEY,              -- UUIDv7
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  tier TEXT DEFAULT 'free',        -- 'free' | 'pro' | 'enterprise'
  max_teams INTEGER DEFAULT 3,
  max_users_per_team INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### `organization_members`
Organization membership and roles.
```sql
CREATE TABLE organization_members (
  id TEXT PRIMARY KEY,
  org_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',       -- Configurable per org
  permissions TEXT DEFAULT '{}',    -- JSON
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(org_id, user_id)
);
```

### Support System

#### `support_tickets`
Admin support ticket system.
```sql
CREATE TABLE support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'open',       -- Configurable: open, in_progress, resolved, closed
  priority TEXT DEFAULT 'medium',   -- Configurable: low, medium, high, urgent
  category TEXT DEFAULT 'general',  -- Configurable: general, billing, technical, etc
  assigned_admin_id TEXT REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME
);
```

#### `support_replies`
Threaded conversation system for tickets.
```sql
CREATE TABLE support_replies (
  id TEXT PRIMARY KEY,
  ticket_id TEXT REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_admin_reply BOOLEAN DEFAULT FALSE,
  is_internal BOOLEAN DEFAULT FALSE, -- Admin-only notes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### System Configuration

#### `system_config`
System-wide configuration and enum definitions.
```sql
CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value TEXT,                       -- JSON for complex values
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

Common configuration keys:
- `task_statuses` - Default task status options
- `priorities` - Default priority levels
- `project_methodologies` - Available project methodologies
- `notification_types` - System notification categories

## User Database (`users/{userId}.db`)

### Project Management

#### `projects`
User's personal projects.
```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT,
  color TEXT DEFAULT '#3b82f6',
  status TEXT DEFAULT 'active',     -- Configurable
  priority TEXT DEFAULT 'medium',   -- Configurable  
  methodology TEXT DEFAULT 'kanban', -- Configurable
  due_date DATETIME,
  completed_at DATETIME,
  settings TEXT DEFAULT '{}',       -- JSON: custom statuses, etc
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### `tasks`
Hierarchical task structure (replaces todos/lists).
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  checklist TEXT DEFAULT '[]',      -- JSON checklist items
  status TEXT DEFAULT 'pending',    -- Values from project.settings
  priority TEXT DEFAULT 'medium',   -- Configurable
  due_date DATETIME,
  completed_at DATETIME,
  estimated_hours DECIMAL(10,2),
  position INTEGER DEFAULT 0,       -- For ordering
  tags TEXT DEFAULT '[]',           -- JSON array
  settings TEXT DEFAULT '{}',       -- JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Collaboration

#### `comments`
Threaded discussions on projects/tasks.
```sql
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')),
  resource_id TEXT NOT NULL,
  user_id TEXT NOT NULL,            -- References system.db users(id)
  content TEXT NOT NULL,
  parent_comment_id TEXT REFERENCES comments(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### `notes`
Activity updates and progress notes.
```sql
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')),
  resource_id TEXT NOT NULL,
  user_id TEXT NOT NULL,            -- References system.db users(id)
  content TEXT NOT NULL,
  note_type TEXT DEFAULT 'update',  -- Configurable: update, progress, change
  metadata TEXT DEFAULT '{}',       -- JSON: old_value, new_value for changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Time Tracking

#### `time_sessions`
Completed time tracking sessions.
```sql
CREATE TABLE time_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  duration_seconds INTEGER,
  description TEXT,
  hourly_rate DECIMAL(10,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### `running_timers`
Active time tracking sessions.
```sql
CREATE TABLE running_timers (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  start_time DATETIME NOT NULL,
  description TEXT
);
```

## Organization Database (`orgs/{orgId}.db`)

Organization databases mirror the user database structure but with team assignment capabilities:

### Key Differences
- `org_teams` - Organization-owned teams
- `org_team_members` - Team membership within organization
- `org_projects` - Projects assigned to teams
- `org_tasks` - Tasks with user assignment across teams
- Cross-user collaboration features
- Organization-wide notifications

### Example: Org Teams
```sql
CREATE TABLE org_teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT NOT NULL,               -- Unique within org
  avatar_url TEXT,
  settings TEXT DEFAULT '{}',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Teams Database (`teams.db`)

Personal team collaboration for free tier users.

### Core Structure
- `teams` - Personal teams (not org-owned)
- `team_members` - Simple team membership
- `chat_channels` - Team communication
- `chat_messages` - Team messages
- `team_webhooks` - Team integration webhooks

## Audit Database (`teams-audit.db`)

Cross-database change tracking and rollback system.

### Audit Tracking
```sql
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  database_name TEXT NOT NULL,      -- Which database was changed
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,             -- INSERT, UPDATE, DELETE
  old_values TEXT,                  -- JSON snapshot
  new_values TEXT,                  -- JSON snapshot
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Rollback Operations
```sql
CREATE TABLE rollback_operations (
  id TEXT PRIMARY KEY,
  initiated_by_user_id TEXT NOT NULL,
  target_database TEXT NOT NULL,
  rollback_to_timestamp DATETIME NOT NULL,
  affected_records INTEGER,
  status TEXT DEFAULT 'pending',    -- pending, completed, failed
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME
);
```

## Schema Relationships

### Cross-Database References
- All databases reference `system.db users(id)` for user identification
- Organization databases reference `system.db organizations(id)`
- Audit database tracks changes across all other databases

### Constraint Strategy
- Foreign keys within databases only
- Application-level constraints for cross-database references
- Audit trail maintains referential integrity history

## Performance Indexes

Each database includes comprehensive indexing:
- Primary key indexes (automatic)
- Foreign key indexes for relationships
- Composite indexes for common query patterns
- Partial indexes for status-based queries

Example indexes:
```sql
-- Common query patterns
CREATE INDEX idx_tasks_project_status ON tasks(project_id, status);
CREATE INDEX idx_tasks_user_due ON tasks(assigned_user_id, due_date);
CREATE INDEX idx_time_sessions_task_user ON time_sessions(task_id, user_id);
```