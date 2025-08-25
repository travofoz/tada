-- FRACTAL TASK MIGRATION
-- Converts existing projects table to fractal task architecture
-- Run this against user databases to migrate to the new system

-- First, add the new columns to tasks table
ALTER TABLE tasks ADD COLUMN is_project BOOLEAN DEFAULT FALSE;
ALTER TABLE tasks ADD COLUMN slug TEXT;
ALTER TABLE tasks ADD COLUMN color TEXT DEFAULT '#3b82f6';
ALTER TABLE tasks ADD COLUMN methodology TEXT DEFAULT 'board';

-- Create temporary backup of existing data
CREATE TABLE _migration_backup_projects AS SELECT * FROM projects;
CREATE TABLE _migration_backup_tasks AS SELECT * FROM tasks;

-- Convert existing projects to root project tasks
INSERT INTO tasks (
  id,
  parent_id,
  title,
  description,
  is_project,
  slug,
  color,
  methodology,
  status,
  priority,
  due_date,
  completed_at,
  settings,
  created_at,
  updated_at
)
SELECT 
  id,
  NULL as parent_id,  -- Projects become root tasks
  name as title,
  description,
  TRUE as is_project,  -- All converted projects are flagged as projects
  slug,
  color,
  methodology,
  status,
  priority,
  due_date,
  completed_at,
  settings,
  created_at,
  updated_at
FROM projects;

-- Update existing tasks to remove project_id reference
-- (Keep them as child tasks of the converted project tasks)
-- No changes needed - project_id becomes irrelevant, parent_id handles hierarchy

-- Create new indexes for fractal architecture
CREATE INDEX IF NOT EXISTS idx_tasks_projects ON tasks(is_project) WHERE is_project = TRUE;
CREATE INDEX IF NOT EXISTS idx_tasks_slug ON tasks(slug) WHERE slug IS NOT NULL;

-- Drop the old projects table
DROP TABLE projects;

-- Clean up - remove backup tables after verification
-- DROP TABLE _migration_backup_projects;
-- DROP TABLE _migration_backup_tasks;

-- Verification queries (uncomment to check migration)
-- SELECT 'Converted Projects' as type, COUNT(*) as count FROM tasks WHERE is_project = TRUE;
-- SELECT 'Regular Tasks' as type, COUNT(*) as count FROM tasks WHERE is_project = FALSE;
-- SELECT 'Root Tasks' as type, COUNT(*) as count FROM tasks WHERE parent_id IS NULL;
-- SELECT 'Child Tasks' as type, COUNT(*) as count FROM tasks WHERE parent_id IS NOT NULL;