-- Seed data for Tada Todo App
-- Creates default admin and user accounts
-- Passwords: admin999 for both accounts (for development only)

PRAGMA foreign_keys=ON;

-- Insert default users
INSERT OR REPLACE INTO users (id, name, email, password_hash, role, created_at, updated_at, hourly_rate, timezone, preferences) VALUES
('0198d60f-ed22-73be-8c01-5d57b25a32da', 'Admin User', 'admin@tada.monster', '$2b$12$6heYTzOmpKSS6jU9.WttSuYZWBZq0C5RfH.Jlte2xhr9Lj4Dcpr.S', 'admin', '2025-08-23 08:33:45', '2025-08-23 08:33:45', 0, 'UTC', '{}'),
('0198d60f-ef39-7f30-bc91-fc1d663d7321', 'Regular User', 'user@tada.monster', '$2b$12$YNQzMVKrIPHDZee80uoml.f6RJQD8ZwUV3Pgclp26upax8Afvko/e', 'user', '2025-08-23 08:33:45', '2025-08-23 08:33:45', 0, 'UTC', '{}');