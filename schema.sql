CREATE TABLE users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , hourly_rate DECIMAL(10,2) DEFAULT 0.00, timezone TEXT DEFAULT 'UTC', preferences TEXT DEFAULT '{}');
CREATE TABLE categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6b7280',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      parent_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      content TEXT, -- Rich JSON content
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      position INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , estimated_hours DECIMAL(10,2), hourly_rate DECIMAL(10,2), track_time BOOLEAN DEFAULT FALSE, tags TEXT DEFAULT '[]');
CREATE TABLE todo_dependencies (
      id TEXT PRIMARY KEY,
      todo_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      depends_on_id TEXT NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(todo_id, depends_on_id)
    );
CREATE INDEX idx_todos_user_id ON todos(user_id);
CREATE INDEX idx_todos_project_id ON todos(project_id);
CREATE INDEX idx_todos_status ON todos(status);
CREATE INDEX idx_todos_parent_id ON todos(parent_id);
CREATE INDEX idx_categories_user_id ON categories(user_id);
CREATE TABLE time_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      duration INTEGER, -- in seconds, calculated
      hourly_rate DECIMAL(10,2),
      billable BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE running_timers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      description TEXT,
      start_time DATETIME NOT NULL,
      hourly_rate DECIMAL(10,2),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id) -- one timer per user
    );
CREATE TABLE files (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    , team_id TEXT REFERENCES teams(id) ON DELETE CASCADE);
CREATE INDEX idx_time_sessions_user_id ON time_sessions(user_id);
CREATE INDEX idx_time_sessions_todo_id ON time_sessions(todo_id);
CREATE INDEX idx_time_sessions_start_time ON time_sessions(start_time);
CREATE INDEX idx_running_timers_user_id ON running_timers(user_id);
CREATE INDEX idx_files_todo_id ON files(todo_id);
CREATE INDEX idx_files_uploaded_by ON files(uploaded_by);
CREATE TABLE teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT UNIQUE NOT NULL, -- URL-friendly identifier
      avatar_url TEXT,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE team_memberships (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
      permissions TEXT DEFAULT '[]', -- JSON array of specific permissions
      invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      invited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      joined_at DATETIME,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, user_id)
    );
CREATE TABLE team_invitations (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      permissions TEXT DEFAULT '[]',
      invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE, -- invitation token
      expires_at DATETIME NOT NULL,
      accepted_at DATETIME,
      rejected_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, email)
    );
CREATE TABLE IF NOT EXISTS "projects" (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES projects(id) ON DELETE CASCADE, -- sub-projects
      name TEXT NOT NULL,
      description TEXT,
      slug TEXT, -- URL-friendly identifier (unique within team/user)
      color TEXT DEFAULT '#3b82f6',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived', 'cancelled')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      due_date DATETIME,
      completed_at DATETIME,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE lists (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES lists(id) ON DELETE CASCADE, -- sub-lists
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#6b7280',
      position INTEGER DEFAULT 0,
      settings TEXT DEFAULT '{}', -- JSON settings
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE resource_permissions (
      id TEXT PRIMARY KEY,
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file')),
      resource_id TEXT NOT NULL,
      grantee_type TEXT NOT NULL CHECK (grantee_type IN ('user', 'team', 'role')),
      grantee_id TEXT NOT NULL, -- user_id, team_id, or role name
      permission_type TEXT NOT NULL CHECK (permission_type IN ('read', 'write', 'delete', 'admin', 'share')),
      granted_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      UNIQUE(resource_type, resource_id, grantee_type, grantee_id, permission_type)
    );
CREATE TABLE activities (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'completed', etc.
      resource_type TEXT NOT NULL CHECK (resource_type IN ('project', 'list', 'todo', 'file', 'team', 'timer')),
      resource_id TEXT NOT NULL,
      target_type TEXT CHECK (target_type IN ('project', 'list', 'todo', 'file', 'team', 'user')),
      target_id TEXT,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      metadata TEXT DEFAULT '{}', -- JSON metadata about the action
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id TEXT REFERENCES activities(id) ON DELETE CASCADE,
      type TEXT NOT NULL, -- 'mention', 'assignment', 'due_date', 'team_invite', etc.
      title TEXT NOT NULL,
      message TEXT,
      read_at DATETIME,
      action_url TEXT, -- deep link to relevant resource
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE channels (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'voice', 'announcement', 'private')),
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE SET NULL,
      position INTEGER DEFAULT 0,
      archived BOOLEAN DEFAULT FALSE,
      settings TEXT DEFAULT '{}', -- JSON settings for permissions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, name)
    );
CREATE TABLE messages (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'image', 'system', 'reaction')),
      parent_id TEXT REFERENCES messages(id) ON DELETE CASCADE, -- for threads
      edited_at DATETIME,
      deleted_at DATETIME,
      metadata TEXT DEFAULT '{}', -- JSON for file info, reactions, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE message_reactions (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(message_id, user_id, emoji)
    );
CREATE TABLE channel_members (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(channel_id, user_id)
    );
CREATE TABLE clipboard_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT,
      content TEXT NOT NULL,
      content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'url', 'code', 'snippet')),
      tags TEXT DEFAULT '[]', -- JSON array of tags
      is_favorite BOOLEAN DEFAULT FALSE,
      usage_count INTEGER DEFAULT 0,
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE TABLE webhooks (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      secret TEXT, -- for webhook signature verification
      events TEXT NOT NULL DEFAULT '[]', -- JSON array of event types
      filters TEXT DEFAULT '{}', -- JSON filters for events
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'failed')),
      last_triggered_at DATETIME,
      failure_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE INDEX idx_teams_owner ON teams(owner_user_id);
CREATE INDEX idx_teams_slug ON teams(slug);
CREATE INDEX idx_team_memberships_team ON team_memberships(team_id);
CREATE INDEX idx_team_memberships_user ON team_memberships(user_id);
CREATE INDEX idx_team_invitations_team ON team_invitations(team_id);
CREATE INDEX idx_team_invitations_token ON team_invitations(token);
CREATE INDEX idx_projects_owner ON projects(owner_user_id);
CREATE INDEX idx_projects_team ON projects(team_id);
CREATE INDEX idx_projects_parent ON projects(parent_id);
CREATE INDEX idx_lists_owner ON lists(owner_user_id);
CREATE INDEX idx_lists_team ON lists(team_id);
CREATE INDEX idx_lists_project ON lists(project_id);
CREATE INDEX idx_resource_permissions_resource ON resource_permissions(resource_type, resource_id);
CREATE INDEX idx_resource_permissions_grantee ON resource_permissions(grantee_type, grantee_id);
CREATE INDEX idx_activities_actor ON activities(actor_user_id);
CREATE INDEX idx_activities_resource ON activities(resource_type, resource_id);
CREATE INDEX idx_activities_team ON activities(team_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read_at);
CREATE INDEX idx_webhooks_owner ON webhooks(owner_user_id);
CREATE INDEX idx_webhooks_team ON webhooks(team_id);
CREATE INDEX idx_channels_team ON channels(team_id);
CREATE INDEX idx_messages_channel ON messages(channel_id);
CREATE INDEX idx_messages_user ON messages(user_id);
CREATE INDEX idx_messages_created ON messages(created_at);
CREATE INDEX idx_message_reactions_message ON message_reactions(message_id);
CREATE INDEX idx_channel_members_channel ON channel_members(channel_id);
CREATE INDEX idx_channel_members_user ON channel_members(user_id);
CREATE TABLE swot_analysis (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      todo_id TEXT REFERENCES todos(id) ON DELETE CASCADE,
      team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('strength', 'weakness', 'opportunity', 'threat')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      details TEXT, -- Additional details/context
      impact_level TEXT DEFAULT 'medium' CHECK (impact_level IN ('low', 'medium', 'high')),
      priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
      ai_generated BOOLEAN DEFAULT FALSE,
      source TEXT DEFAULT 'manual', -- manual, ai_estimation, import, etc.
      metadata TEXT DEFAULT '{}', -- JSON for additional context
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
CREATE INDEX idx_swot_user_id ON swot_analysis(user_id);
CREATE INDEX idx_swot_project_id ON swot_analysis(project_id);
CREATE INDEX idx_swot_todo_id ON swot_analysis(todo_id);
CREATE INDEX idx_swot_team_id ON swot_analysis(team_id);
CREATE INDEX idx_swot_category ON swot_analysis(category);
CREATE INDEX idx_swot_status ON swot_analysis(status);
CREATE TABLE task_dependencies (
  id TEXT PRIMARY KEY,
  blocking_task_id TEXT NOT NULL,
  blocked_task_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT NOT NULL,
  FOREIGN KEY (blocking_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE(blocking_task_id, blocked_task_id)
);
CREATE TABLE project_phases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  project_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  start_date DATETIME,
  end_date DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  position INTEGER DEFAULT 0,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
