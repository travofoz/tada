-- USER DATABASE SCHEMA
-- Everything is a task. Some tasks are special (projects).
-- Hierarchical structure with infinite depth.

PRAGMA foreign_keys = ON;

-- TASKS: The core entity
-- Projects are just tasks with is_project = TRUE
-- Hierarchical structure with parent-child relationships
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES tasks(id) ON DELETE CASCADE, -- NULL = root level
  
  -- CORE TASK FIELDS (all tasks have these)
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending' NOT NULL, -- pending, in_progress, completed, cancelled
  priority TEXT DEFAULT 'medium' NOT NULL, -- low, medium, high, urgent
  due_date DATETIME,
  completed_at DATETIME,
  estimated_hours DECIMAL(10,2),
  actual_hours DECIMAL(10,2) DEFAULT 0,
  position INTEGER DEFAULT 0, -- Order among siblings
  tags TEXT DEFAULT '[]', -- JSON array of strings
  
  -- PROJECT DESIGNATION (can be applied to any task)
  is_project BOOLEAN DEFAULT FALSE,
  
  -- PROJECT-SPECIFIC FIELDS (only used when is_project = TRUE)
  slug TEXT, -- URL-friendly identifier
  color TEXT DEFAULT '#3b82f6', -- Visual theme color
  methodology TEXT DEFAULT 'board' NOT NULL, -- board, list, timeline, kanban
  
  -- TASK-SPECIFIC FIELDS  
  checklist TEXT DEFAULT '[]', -- JSON: [{text: "item", completed: false}, ...]
  
  -- METADATA
  settings TEXT DEFAULT '{}', -- JSON config (inherits from parent project)
  metadata TEXT DEFAULT '{}', -- JSON for custom fields, AI data, etc
  
  -- TIMESTAMPS
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- TASK DEPENDENCIES (any task can depend on any other task)
CREATE TABLE task_dependencies (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  dependency_type TEXT DEFAULT 'blocks' NOT NULL, -- blocks, relates_to, duplicates
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(task_id, depends_on_task_id)
);

-- COMMENTS (threaded discussions on any task)
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_comment_id TEXT REFERENCES comments(id), -- Threading support
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- NOTES (updates, progress notes, activity log)
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  note_type TEXT DEFAULT 'update' NOT NULL, -- update, status_change, time_log, ai_insight
  metadata TEXT DEFAULT '{}', -- JSON: old_value, new_value for changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- FILES (attachments on any task)
CREATE TABLE files (
  id TEXT PRIMARY KEY, -- matches filesystem filename (UUIDv7)
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- TIME TRACKING (track time against any task)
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

-- ACTIVE TIMERS (currently running time sessions)
CREATE TABLE running_timers (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  start_time DATETIME NOT NULL,
  description TEXT
);

-- SWOT ANALYSIS (can be applied to any task, especially projects)
CREATE TABLE swot_analysis (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('strength', 'weakness', 'opportunity', 'threat')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  impact_level TEXT DEFAULT 'medium' NOT NULL, -- low, medium, high, critical
  status TEXT DEFAULT 'active' NOT NULL, -- active, addressed, dismissed
  ai_generated BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- CATEGORIES (global tags for organization)
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6b7280',
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- USER WEBHOOKS
CREATE TABLE user_webhooks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  webhook_type TEXT DEFAULT 'outgoing' CHECK (webhook_type IN ('incoming', 'outgoing')) NOT NULL,
  url TEXT,
  events TEXT DEFAULT '[]', -- JSON array
  config TEXT DEFAULT '{}', -- JSON: headers, auth, etc
  is_active BOOLEAN DEFAULT TRUE,
  secret_key TEXT,
  last_triggered DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- WEBHOOK LOGS
CREATE TABLE webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT REFERENCES user_webhooks(id) ON DELETE CASCADE,
  direction TEXT CHECK (direction IN ('incoming', 'outgoing')) NOT NULL,
  event_type TEXT NOT NULL,
  request_data TEXT, -- JSON
  response_data TEXT, -- JSON
  status_code INTEGER,
  error_message TEXT,
  duration_ms INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- USER ACTIVITIES (activity feed)
CREATE TABLE activities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL, -- task_created, task_completed, project_created, etc
  title TEXT NOT NULL,
  description TEXT,
  task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL, -- Related task
  metadata TEXT DEFAULT '{}', -- JSON context
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- USER NOTIFICATIONS
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  type TEXT DEFAULT 'info' NOT NULL, -- info, warning, success, error
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  action_url TEXT, -- Deep link
  is_read BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- AI CONVERSATIONS (persistent AI assistant sessions)
CREATE TABLE ai_conversations (
  id TEXT PRIMARY KEY,
  name TEXT,
  conversation_data TEXT NOT NULL, -- JSON array of messages
  task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL, -- Associated task context
  tool_count INTEGER DEFAULT 0,
  token_usage TEXT DEFAULT '{}', -- JSON stats
  status TEXT DEFAULT 'active' NOT NULL, -- active, archived, completed
  last_message_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- AUDIT LOG (for rollback and history)
CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL, -- created, updated, deleted
  resource_type TEXT NOT NULL, -- task, comment, etc
  resource_id TEXT NOT NULL,
  old_data TEXT, -- JSON snapshot before
  new_data TEXT, -- JSON snapshot after
  change_group_id TEXT, -- Group related changes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX idx_tasks_parent ON tasks(parent_id);
CREATE INDEX idx_tasks_projects ON tasks(is_project) WHERE is_project = TRUE;
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX idx_tasks_slug ON tasks(slug) WHERE slug IS NOT NULL;
CREATE INDEX idx_tasks_created ON tasks(created_at);

CREATE INDEX idx_task_deps_task ON task_dependencies(task_id);
CREATE INDEX idx_task_deps_depends ON task_dependencies(depends_on_task_id);

CREATE INDEX idx_comments_task ON comments(task_id);
CREATE INDEX idx_comments_parent ON comments(parent_comment_id);

CREATE INDEX idx_notes_task ON notes(task_id);
CREATE INDEX idx_notes_type ON notes(note_type);

CREATE INDEX idx_files_task ON files(task_id);

CREATE INDEX idx_time_sessions_task ON time_sessions(task_id);
CREATE INDEX idx_time_sessions_start ON time_sessions(start_time);

CREATE INDEX idx_swot_task ON swot_analysis(task_id);
CREATE INDEX idx_swot_category ON swot_analysis(category);

CREATE INDEX idx_activities_created ON activities(created_at DESC);
CREATE INDEX idx_activities_type ON activities(type);

CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

CREATE INDEX idx_ai_conversations_status ON ai_conversations(status);
CREATE INDEX idx_ai_conversations_updated ON ai_conversations(updated_at);