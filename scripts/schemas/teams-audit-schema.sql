-- teams-audit.db schema
-- Team-level change tracking and rollback system

PRAGMA foreign_keys = ON;

-- Team audit log (for cross-user rollback)
CREATE TABLE team_audit_log (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL, -- references teams.db teams(id) or orgs/{orgId}.db org_teams(id)
  actor_user_id TEXT NOT NULL, -- references system.db users(id)
  action_type TEXT NOT NULL, -- 'created', 'updated', 'deleted'
  resource_type TEXT NOT NULL, -- 'project', 'task', 'comment', 'file', etc
  resource_id TEXT NOT NULL,
  old_data TEXT, -- JSON snapshot before change
  new_data TEXT, -- JSON snapshot after change
  change_group_id TEXT, -- Group related changes (e.g., delete parent+children)
  metadata TEXT DEFAULT '{}', -- JSON: additional context
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Rollback operations (track what has been rolled back)
CREATE TABLE rollback_operations (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL,
  performed_by_user_id TEXT NOT NULL, -- references system.db users(id)
  rollback_to_timestamp DATETIME NOT NULL,
  affected_resources TEXT, -- JSON array of {type, id} objects
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')) NOT NULL,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME
);

-- Indexes
CREATE INDEX idx_team_audit_team ON team_audit_log(team_id);
CREATE INDEX idx_team_audit_actor ON team_audit_log(actor_user_id);
CREATE INDEX idx_team_audit_resource ON team_audit_log(resource_type, resource_id);
CREATE INDEX idx_team_audit_created ON team_audit_log(created_at);
CREATE INDEX idx_team_audit_change_group ON team_audit_log(change_group_id);
CREATE INDEX idx_rollback_team ON rollback_operations(team_id);
CREATE INDEX idx_rollback_performed_by ON rollback_operations(performed_by_user_id);
CREATE INDEX idx_rollback_status ON rollback_operations(status);