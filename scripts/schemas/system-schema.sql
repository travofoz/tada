-- system.db schema
-- Core system configuration and user authentication

PRAGMA foreign_keys = ON;

-- System users (authentication only)
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  timezone TEXT DEFAULT 'UTC',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organizations (paid entities that can own teams)
CREATE TABLE organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  tier TEXT DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'enterprise')) NOT NULL, -- Keep constrained for billing logic
  max_teams INTEGER DEFAULT 3,
  max_users_per_team INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organization memberships
CREATE TABLE organization_members (
  id TEXT PRIMARY KEY,
  org_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' NOT NULL, -- Values configurable per organization
  permissions TEXT DEFAULT '{}', -- JSON
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(org_id, user_id)
);

-- System configuration
CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value TEXT,
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Configuration templates (workflow templates, notification templates, etc.)
CREATE TABLE config_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'board_config', 'waterfall_config', 'notification_config', etc.
  config_json TEXT NOT NULL, -- JSON configuration object
  description TEXT,
  category TEXT DEFAULT 'system' CHECK (category IN ('system', 'user', 'ai_generated', 'shared')) NOT NULL,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  is_system_default BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Support tickets (admin support system)
CREATE TABLE support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'open' NOT NULL, -- Values defined in system config (open, in_progress, resolved, closed)
  priority TEXT DEFAULT 'medium' NOT NULL, -- Values defined in system config  
  category TEXT DEFAULT 'general' NOT NULL, -- Values defined in system config
  assigned_admin_id TEXT REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME
);

-- Support ticket replies (threaded conversations)
CREATE TABLE support_replies (
  id TEXT PRIMARY KEY,
  ticket_id TEXT REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_admin_reply BOOLEAN DEFAULT FALSE,
  is_internal BOOLEAN DEFAULT FALSE, -- Internal admin notes not visible to user
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Support attachments (files attached to tickets/replies)
CREATE TABLE support_attachments (
  id TEXT PRIMARY KEY, -- matches filesystem filename (UUIDv7)
  ticket_id TEXT REFERENCES support_tickets(id) ON DELETE CASCADE,
  reply_id TEXT REFERENCES support_replies(id) ON DELETE CASCADE, -- NULL if attached to ticket
  uploaded_by_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- System notifications (admin to users)
CREATE TABLE system_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE, -- NULL for all users
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  notification_type TEXT DEFAULT 'info' NOT NULL, -- Values defined in system config
  action_url TEXT, -- Optional action link
  is_dismissible BOOLEAN DEFAULT TRUE,
  expires_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Notification reads (track who has seen what)
CREATE TABLE system_notification_reads (
  id TEXT PRIMARY KEY,
  notification_id TEXT REFERENCES system_notifications(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(notification_id, user_id)
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_orgs_slug ON organizations(slug);
CREATE INDEX idx_org_members_org ON organization_members(org_id);
CREATE INDEX idx_org_members_user ON organization_members(user_id);
CREATE INDEX idx_support_tickets_user ON support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
CREATE INDEX idx_support_tickets_assigned ON support_tickets(assigned_admin_id);
CREATE INDEX idx_support_tickets_category ON support_tickets(category);
CREATE INDEX idx_support_replies_ticket ON support_replies(ticket_id);
CREATE INDEX idx_support_replies_user ON support_replies(user_id);
CREATE INDEX idx_support_attachments_ticket ON support_attachments(ticket_id);
CREATE INDEX idx_support_attachments_reply ON support_attachments(reply_id);
CREATE INDEX idx_system_notifications_user ON system_notifications(user_id);
CREATE INDEX idx_system_notifications_type ON system_notifications(notification_type);
CREATE INDEX idx_system_notifications_expires ON system_notifications(expires_at);
CREATE INDEX idx_notification_reads_notification ON system_notification_reads(notification_id);
CREATE INDEX idx_notification_reads_user ON system_notification_reads(user_id);
CREATE INDEX idx_config_templates_type ON config_templates(type);
CREATE INDEX idx_config_templates_category ON config_templates(category);
CREATE INDEX idx_config_templates_created_by ON config_templates(created_by_user_id);
CREATE INDEX idx_config_templates_system_default ON config_templates(is_system_default);