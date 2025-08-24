-- teams.db schema
-- Personal teams and collaboration (free tier)

PRAGMA foreign_keys = ON;

-- Personal teams (not owned by orgs)
CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  owner_user_id TEXT NOT NULL, -- references system.db users(id)
  settings TEXT DEFAULT '{}', -- JSON: max_task_depth, permissions, etc
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team memberships
CREATE TABLE team_members (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')) NOT NULL,
  permissions TEXT DEFAULT '{}', -- JSON
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_id, user_id)
);

-- Team chat channels
CREATE TABLE chat_channels (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  created_by_user_id TEXT NOT NULL, -- references system.db users(id)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team chat messages
CREATE TABLE chat_messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT REFERENCES chat_channels(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- references system.db users(id)
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')) NOT NULL,
  reply_to_message_id TEXT REFERENCES chat_messages(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team webhooks (both incoming and outgoing)
CREATE TABLE team_webhooks (
  id TEXT PRIMARY KEY,
  team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  webhook_type TEXT DEFAULT 'outgoing' CHECK (webhook_type IN ('incoming', 'outgoing')) NOT NULL,
  url TEXT, -- NULL for incoming webhooks
  events TEXT DEFAULT '[]', -- JSON array of events to trigger/accept
  config TEXT DEFAULT '{}', -- JSON: headers, auth, filters, etc
  is_active BOOLEAN DEFAULT TRUE,
  secret_key TEXT,
  last_triggered DATETIME,
  created_by_user_id TEXT NOT NULL, -- references system.db users(id)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team webhook logs (requests and responses)
CREATE TABLE team_webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT REFERENCES team_webhooks(id) ON DELETE CASCADE,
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

-- Indexes
CREATE INDEX idx_teams_owner ON teams(owner_user_id);
CREATE INDEX idx_teams_slug ON teams(slug);
CREATE INDEX idx_team_members_team ON team_members(team_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);
CREATE INDEX idx_chat_channels_team ON chat_channels(team_id);
CREATE INDEX idx_chat_messages_channel ON chat_messages(channel_id);
CREATE INDEX idx_chat_messages_user ON chat_messages(user_id);
CREATE INDEX idx_webhooks_team ON team_webhooks(team_id);
CREATE INDEX idx_team_webhook_logs_webhook ON team_webhook_logs(webhook_id);
CREATE INDEX idx_team_webhook_logs_direction ON team_webhook_logs(direction);
CREATE INDEX idx_team_webhook_logs_created ON team_webhook_logs(created_at);