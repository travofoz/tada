-- org.db schema template  
-- Organization data (one DB per organization)

PRAGMA foreign_keys = ON;

-- Organization teams (org-owned teams)
CREATE TABLE org_teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT NOT NULL, -- unique within org
  avatar_url TEXT,
  settings TEXT DEFAULT '{}', -- JSON: max_task_depth, permissions, etc
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization team memberships
CREATE TABLE org_team_members (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES org_teams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  role TEXT DEFAULT 'member' NOT NULL, -- Values defined in org settings (admin, member, viewer, etc)
  permissions TEXT DEFAULT '{}', -- JSON
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_id, user_id)
);

-- Organization projects (owned by org, can be assigned to teams)
CREATE TABLE org_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT,
  color TEXT DEFAULT '#3b82f6',
  status TEXT DEFAULT 'active' NOT NULL, -- Values defined in org settings
  priority TEXT DEFAULT 'medium' NOT NULL, -- Values defined in org settings
  methodology TEXT DEFAULT 'kanban' NOT NULL, -- Values defined in org settings
  assigned_team_id TEXT REFERENCES org_teams(id),
  due_date DATETIME,
  completed_at DATETIME,
  settings TEXT DEFAULT '{}', -- JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization tasks (hierarchical)
CREATE TABLE org_tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES org_projects(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES org_tasks(id) ON DELETE CASCADE,
  assigned_user_id TEXT, -- references system.db users(id)
  title TEXT NOT NULL,
  description TEXT,
  checklist TEXT DEFAULT '[]', -- JSON
  status TEXT DEFAULT 'pending' NOT NULL, -- Status values defined in project.settings
  priority TEXT DEFAULT 'medium' NOT NULL, -- Values defined in org settings
  due_date DATETIME,
  completed_at DATETIME,
  estimated_hours DECIMAL(10,2),
  position INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]', -- JSON array
  settings TEXT DEFAULT '{}', -- JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization chat channels
CREATE TABLE org_chat_channels (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES org_teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  created_by_user_id TEXT NOT NULL, -- references system.db users(id)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization chat messages
CREATE TABLE org_chat_messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT REFERENCES org_chat_channels(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')) NOT NULL,
  reply_to_message_id TEXT REFERENCES org_chat_messages(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization task dependencies
CREATE TABLE org_task_dependencies (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES org_tasks(id) ON DELETE CASCADE,
  depends_on_task_id TEXT REFERENCES org_tasks(id) ON DELETE CASCADE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(task_id, depends_on_task_id)
);

-- Organization categories
CREATE TABLE org_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6b7280',
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization comments (threaded discussions)
CREATE TABLE org_comments (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')) NOT NULL,
  resource_id TEXT NOT NULL,
  user_id TEXT NOT NULL, -- references system.db users(id)
  content TEXT NOT NULL,
  parent_comment_id TEXT REFERENCES org_comments(id), -- for threading
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization notes/updates (activity/progress updates)
CREATE TABLE org_notes (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')) NOT NULL,
  resource_id TEXT NOT NULL,
  user_id TEXT NOT NULL, -- references system.db users(id)
  content TEXT NOT NULL,
  note_type TEXT DEFAULT 'update' NOT NULL, -- Values defined in org settings
  metadata TEXT DEFAULT '{}', -- JSON: old_value, new_value for changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization files (actual files stored in filesystem)
CREATE TABLE org_files (
  id TEXT PRIMARY KEY, -- matches filesystem filename (UUIDv7)
  resource_type TEXT CHECK (resource_type IN ('project', 'task', 'comment')) NOT NULL,
  resource_id TEXT NOT NULL,
  uploaded_by_user_id TEXT NOT NULL, -- references system.db users(id)
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization time tracking (for org-assigned tasks)
CREATE TABLE org_time_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES org_tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  duration_seconds INTEGER,
  description TEXT,
  hourly_rate DECIMAL(10,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization running timers
CREATE TABLE org_running_timers (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES org_tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  start_time DATETIME NOT NULL,
  description TEXT
);

-- Organization webhooks (both incoming and outgoing)
CREATE TABLE org_webhooks (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES org_teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  webhook_type TEXT DEFAULT 'outgoing' CHECK (webhook_type IN ('incoming', 'outgoing')) NOT NULL, -- Keep constrained for system logic
  url TEXT, -- NULL for incoming webhooks
  events TEXT DEFAULT '[]', -- JSON array of events to trigger/accept
  config TEXT DEFAULT '{}', -- JSON: headers, auth, filters, etc
  is_active BOOLEAN DEFAULT TRUE,
  secret_key TEXT,
  last_triggered DATETIME,
  created_by_user_id TEXT NOT NULL, -- references system.db users(id)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization webhook logs (requests and responses)
CREATE TABLE org_webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT REFERENCES org_webhooks(id) ON DELETE CASCADE,
  direction TEXT CHECK (direction IN ('incoming', 'outgoing')) NOT NULL,
  event_type TEXT NOT NULL,
  request_method TEXT,
  request_url TEXT,
  request_headers TEXT, -- JSON
  request_body TEXT,
  response_status INTEGER,
  response_headers TEXT, -- JSON
  response_body TEXT,
  error_message TEXT,
  duration_ms INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization notifications (org-wide announcements, task updates, etc)
CREATE TABLE org_notifications (
  id TEXT PRIMARY KEY,
  sender_user_id TEXT, -- references system.db users(id), NULL for system notifications
  team_id TEXT REFERENCES org_teams(id) ON DELETE CASCADE, -- NULL for org-wide notifications
  notification_type TEXT DEFAULT 'info' NOT NULL, -- Values defined in org settings
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  resource_type TEXT CHECK (resource_type IN ('project', 'task', 'comment')),
  resource_id TEXT,
  action_url TEXT, -- Deep link to relevant resource
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization notification reads (track who has seen org notifications)
CREATE TABLE org_notification_reads (
  id TEXT PRIMARY KEY,
  notification_id TEXT REFERENCES org_notifications(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(notification_id, user_id)
);

-- Organization audit log (automatic change tracking)
CREATE TABLE org_audit_log (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL, -- created, updated, deleted, rollback
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  old_data TEXT, -- JSON of previous state
  new_data TEXT, -- JSON of new state
  change_group_id TEXT, -- Group related changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization settings
CREATE TABLE org_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_org_teams_slug ON org_teams(slug);
CREATE INDEX idx_org_team_members_team ON org_team_members(team_id);
CREATE INDEX idx_org_team_members_user ON org_team_members(user_id);
CREATE INDEX idx_org_projects_team ON org_projects(assigned_team_id);
CREATE INDEX idx_org_tasks_project ON org_tasks(project_id);
CREATE INDEX idx_org_tasks_parent ON org_tasks(parent_id);
CREATE INDEX idx_org_tasks_assigned ON org_tasks(assigned_user_id);
CREATE INDEX idx_org_task_deps_task ON org_task_dependencies(task_id);
CREATE INDEX idx_org_comments_resource ON org_comments(resource_type, resource_id);
CREATE INDEX idx_org_notes_resource ON org_notes(resource_type, resource_id);
CREATE INDEX idx_org_notes_type ON org_notes(note_type);
CREATE INDEX idx_org_files_resource ON org_files(resource_type, resource_id);
CREATE INDEX idx_org_time_sessions_task ON org_time_sessions(task_id);
CREATE INDEX idx_org_time_sessions_user ON org_time_sessions(user_id);
CREATE INDEX idx_org_running_timers_task ON org_running_timers(task_id);
CREATE INDEX idx_org_webhooks_team ON org_webhooks(team_id);
CREATE INDEX idx_org_webhook_logs_webhook ON org_webhook_logs(webhook_id);
CREATE INDEX idx_org_webhook_logs_direction ON org_webhook_logs(direction);
CREATE INDEX idx_org_webhook_logs_created ON org_webhook_logs(created_at);
CREATE INDEX idx_org_notifications_sender ON org_notifications(sender_user_id);
CREATE INDEX idx_org_notifications_team ON org_notifications(team_id);
CREATE INDEX idx_org_notifications_type ON org_notifications(notification_type);
CREATE INDEX idx_org_notifications_resource ON org_notifications(resource_type, resource_id);
CREATE INDEX idx_org_notification_reads_notification ON org_notification_reads(notification_id);
CREATE INDEX idx_org_notification_reads_user ON org_notification_reads(user_id);
CREATE INDEX idx_org_chat_channels_team ON org_chat_channels(team_id);
CREATE INDEX idx_org_chat_messages_channel ON org_chat_messages(channel_id);
CREATE INDEX idx_org_audit_resource ON org_audit_log(resource_type, resource_id);
CREATE INDEX idx_org_audit_created ON org_audit_log(created_at);
CREATE INDEX idx_org_audit_action ON org_audit_log(action_type);
CREATE INDEX idx_org_audit_group ON org_audit_log(change_group_id);