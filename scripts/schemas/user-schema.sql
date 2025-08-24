-- user.db schema template
-- Individual user data (one DB per user)

PRAGMA foreign_keys = ON;

-- User's projects
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT,
  color TEXT DEFAULT '#3b82f6',
  status TEXT DEFAULT 'active' NOT NULL, -- Values defined in system/org settings
  priority TEXT DEFAULT 'medium' NOT NULL, -- Values defined in project.settings
  methodology TEXT DEFAULT 'board' NOT NULL, -- Values defined in system/org settings
  due_date DATETIME,
  completed_at DATETIME,
  settings TEXT DEFAULT '{}', -- JSON: max_task_depth, team sharing, etc
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Hierarchical tasks (replaces both todos and lists)
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES tasks(id) ON DELETE CASCADE, -- NULL = root level
  title TEXT NOT NULL,
  description TEXT,
  checklist TEXT DEFAULT '[]', -- JSON: [{text: "item", completed: false}, ...]
  status TEXT DEFAULT 'pending' NOT NULL, -- Status values defined in project.settings
  priority TEXT DEFAULT 'medium' NOT NULL, -- Values defined in project.settings
  due_date DATETIME,
  completed_at DATETIME,
  estimated_hours DECIMAL(10,2),
  position INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]', -- JSON array
  settings TEXT DEFAULT '{}', -- JSON: team permissions, etc
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Task dependencies (same level tasks can depend on each other)
CREATE TABLE task_dependencies (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(task_id, depends_on_task_id)
);

-- Categories (structured tagging)
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6b7280',
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Comments on projects and tasks (threaded discussions)
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')) NOT NULL,
  resource_id TEXT NOT NULL,
  content TEXT NOT NULL,
  parent_comment_id TEXT REFERENCES comments(id), -- for threading
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Notes/updates on projects and tasks (activity/progress updates)  
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')) NOT NULL,
  resource_id TEXT NOT NULL,
  content TEXT NOT NULL,
  note_type TEXT DEFAULT 'update' NOT NULL, -- Values defined in system/org settings
  metadata TEXT DEFAULT '{}', -- JSON: old_value, new_value for changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- File references (actual files stored in filesystem)
CREATE TABLE files (
  id TEXT PRIMARY KEY, -- matches filesystem filename (UUIDv7)
  resource_type TEXT CHECK (resource_type IN ('project', 'task', 'comment')) NOT NULL,
  resource_id TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Time tracking (ALL time sessions, even for shared team work)
CREATE TABLE time_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  duration_seconds INTEGER,
  description TEXT,
  hourly_rate DECIMAL(10,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Currently running timers
CREATE TABLE running_timers (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  start_time DATETIME NOT NULL,
  description TEXT
);

-- User webhooks (both incoming and outgoing)
CREATE TABLE user_webhooks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  webhook_type TEXT DEFAULT 'outgoing' CHECK (webhook_type IN ('incoming', 'outgoing')) NOT NULL, -- Keep constrained for system logic
  url TEXT, -- NULL for incoming webhooks
  events TEXT DEFAULT '[]', -- JSON array of events to trigger/accept
  config TEXT DEFAULT '{}', -- JSON: headers, auth, filters, etc
  is_active BOOLEAN DEFAULT TRUE,
  secret_key TEXT,
  last_triggered DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Webhook logs (requests and responses)
CREATE TABLE user_webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT REFERENCES user_webhooks(id) ON DELETE CASCADE,
  direction TEXT CHECK (direction IN ('incoming', 'outgoing')) NOT NULL, -- Keep constrained for system logic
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

-- User activities (activity log for dashboard)
CREATE TABLE user_activities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL, -- 'task_created', 'task_completed', 'project_created', etc
  title TEXT NOT NULL,
  description TEXT,
  entity_type TEXT, -- 'task', 'project', 'note', etc
  entity_id TEXT, -- ID of the related entity
  metadata TEXT, -- JSON with additional context
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index for activity queries
CREATE INDEX idx_user_activities_created_at ON user_activities(created_at DESC);
CREATE INDEX idx_user_activities_type ON user_activities(type);

-- User notifications (project/task updates, mentions, etc)
CREATE TABLE user_notifications (
  id TEXT PRIMARY KEY,
  sender_user_id TEXT, -- references system.db users(id), NULL for system notifications
  notification_type TEXT DEFAULT 'info' NOT NULL, -- Values defined in system/org settings
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  resource_type TEXT CHECK (resource_type IN ('project', 'task', 'comment')),
  resource_id TEXT,
  action_url TEXT, -- Deep link to relevant resource
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- SWOT analysis (Strengths, Weaknesses, Opportunities, Threats) - 4-square strategic analysis
CREATE TABLE swot_analysis (
  id TEXT PRIMARY KEY,
  resource_type TEXT CHECK (resource_type IN ('project', 'task')) NOT NULL,
  resource_id TEXT NOT NULL, -- Can be any project or any task (parent or leaf)
  category TEXT NOT NULL, -- Values defined in system/org settings: strength, weakness, opportunity, threat
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  details TEXT, -- Additional details/context
  impact_level TEXT DEFAULT 'medium' NOT NULL, -- Values defined in system/org settings
  status TEXT DEFAULT 'active' NOT NULL, -- Values defined in system/org settings
  ai_generated BOOLEAN DEFAULT FALSE,
  source TEXT DEFAULT 'manual', -- manual, ai-estimation, import
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User audit log (for personal rollback)
CREATE TABLE user_audit_log (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted'
  resource_type TEXT NOT NULL, -- 'project', 'task', 'comment', etc
  resource_id TEXT NOT NULL,
  old_data TEXT, -- JSON snapshot before change
  new_data TEXT, -- JSON snapshot after change
  change_group_id TEXT, -- Group related changes (e.g., delete parent+children)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- AI Assistant conversations (for persistence and resumption)
CREATE TABLE ai_conversations (
  id TEXT PRIMARY KEY,
  name TEXT, -- User-provided name for the conversation
  conversation_data TEXT NOT NULL, -- JSON array of message history
  tool_count INTEGER DEFAULT 0, -- Number of tools available when saved
  token_usage TEXT DEFAULT '{}', -- JSON: total token usage stats
  status TEXT DEFAULT 'active' NOT NULL, -- active, archived, completed
  last_message_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_parent ON tasks(parent_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_task_deps_task ON task_dependencies(task_id);
CREATE INDEX idx_task_deps_depends ON task_dependencies(depends_on_task_id);
CREATE INDEX idx_comments_resource ON comments(resource_type, resource_id);
CREATE INDEX idx_notes_resource ON notes(resource_type, resource_id);
CREATE INDEX idx_notes_type ON notes(note_type);
CREATE INDEX idx_files_resource ON files(resource_type, resource_id);
CREATE INDEX idx_time_sessions_task ON time_sessions(task_id);
CREATE INDEX idx_time_sessions_start ON time_sessions(start_time);
CREATE INDEX idx_running_timers_task ON running_timers(task_id);
CREATE INDEX idx_webhook_logs_webhook ON user_webhook_logs(webhook_id);
CREATE INDEX idx_webhook_logs_direction ON user_webhook_logs(direction);
CREATE INDEX idx_webhook_logs_created ON user_webhook_logs(created_at);
CREATE INDEX idx_user_notifications_sender ON user_notifications(sender_user_id);
CREATE INDEX idx_user_notifications_type ON user_notifications(notification_type);
CREATE INDEX idx_user_notifications_read ON user_notifications(is_read);
CREATE INDEX idx_user_notifications_resource ON user_notifications(resource_type, resource_id);
CREATE INDEX idx_user_notifications_created ON user_notifications(created_at);
CREATE INDEX idx_swot_resource ON swot_analysis(resource_type, resource_id);
CREATE INDEX idx_swot_category ON swot_analysis(category);
CREATE INDEX idx_swot_impact ON swot_analysis(impact_level);
CREATE INDEX idx_swot_status ON swot_analysis(status);
CREATE INDEX idx_audit_resource ON user_audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_created ON user_audit_log(created_at);
CREATE INDEX idx_ai_conversations_status ON ai_conversations(status);
CREATE INDEX idx_ai_conversations_updated ON ai_conversations(updated_at);