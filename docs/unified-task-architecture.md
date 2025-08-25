# Unified Task Architecture

## Overview

The unified task architecture eliminates the artificial boundary between tasks and projects by treating everything as a task in a hierarchical tree structure. Some tasks are special (projects) but they share the same underlying data model.

## Core Concepts

### Task-Project Unification
- **Everything is a task** - Projects are just tasks with `is_project = true`
- **Hierarchical structure** - Tasks can have parent-child relationships via `parent_id`
- **Flexible organization** - Projects can exist at any level in the hierarchy
- **Consistent API** - Single unified API for both tasks and projects

### Database Schema

```sql
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    parent_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    is_project BOOLEAN DEFAULT FALSE,
    slug TEXT,
    color TEXT DEFAULT '#3b82f6',
    methodology TEXT DEFAULT 'board',
    status TEXT DEFAULT 'pending',
    priority TEXT DEFAULT 'medium',
    due_date TEXT,
    completed_at TEXT,
    estimated_hours REAL,
    hourly_rate REAL,
    track_time BOOLEAN DEFAULT FALSE,
    tags TEXT DEFAULT '[]',
    checklist TEXT DEFAULT '[]',
    settings TEXT DEFAULT '{}',
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Key Fields

- `is_project`: Boolean flag marking special project tasks
- `parent_id`: Creates hierarchical relationships 
- `slug`: Human-readable URL identifier (projects only)
- `color`: Visual identifier (projects only)
- `methodology`: Project management approach (board, waterfall, etc.)
- `tags`, `checklist`, `settings`, `metadata`: JSON fields for complex data

## API Design

### Unified Endpoints

All operations use the same `/api/tasks` endpoints:

```javascript
// Create a regular task
POST /api/tasks
{
  "title": "Fix login bug",
  "parent_id": "project-123",
  "is_project": false
}

// Create a project (special task)
POST /api/tasks  
{
  "title": "E-commerce Platform",
  "is_project": true,
  "methodology": "board",
  "color": "#10b981"
}
```

### Legacy Project Endpoints

For backward compatibility, `/api/projects` endpoints still exist but they:
- Query the `tasks` table with `is_project = true`
- Map `name` field to `title` for compatibility
- Handle JSON field hydration

## Frontend Components

### Project Dashboard
- Lists all tasks where `is_project = true`
- Handles both project creation and task management
- Unified task tree visualization

### Task Management
- Single component handles both tasks and projects
- Hierarchical task display with parent-child relationships
- Project promotion (convert task to project)

## Migration Strategy

### Database Migration
1. Add new fields to existing `tasks` table
2. Import existing projects as special tasks with `is_project = true`
3. Update foreign key references from `project_id` to `parent_id`
4. Drop old `projects` table

### Code Migration
1. Update all API routes to use unified task operations
2. Replace service layer calls with direct database operations
3. Update frontend components to handle unified model
4. Add ARIA attributes for AI tooling integration

## Benefits

### Simplified Architecture
- Single table for all hierarchical data
- Eliminates duplicate CRUD operations
- Reduces cognitive overhead

### Enhanced Flexibility  
- Projects can be nested within other projects
- Tasks can be promoted to projects without data migration
- Natural hierarchical organization

### Better AI Integration
- Unified data model simplifies AI understanding
- Consistent ARIA attributes across all components
- Single source of truth for task/project data

## Implementation Details

### JSON Field Hydration
All JSON fields are automatically parsed on retrieval:

```javascript
const task = userDb.selectOne('tasks', { where: { id } });
if (task) {
  task.tags = JSON.parse(task.tags || '[]');
  task.checklist = JSON.parse(task.checklist || '[]');
  task.settings = JSON.parse(task.settings || '{}');
  task.metadata = JSON.parse(task.metadata || '{}');
}
```

### Hierarchical Queries
Get all tasks under a project:

```javascript
const tasks = userDb.select('tasks', {
  where: { parent_id: projectId },
  orderBy: { status: 'ASC', priority: 'DESC' }
});
```

### Project vs Task Filtering
```javascript
// Get only projects
const projects = userDb.select('tasks', { 
  where: { is_project: true } 
});

// Get only regular tasks  
const tasks = userDb.select('tasks', { 
  where: { is_project: false } 
});
```

## ARIA Integration

All components include comprehensive ARIA attributes for AI tooling:

```jsx
<div
  role="application"
  aria-label="Project management interface"
  data-tool-context="projects,dashboard"
  data-tool-action="projects.manage"
>
```

This enables AI assistants to understand and interact with the interface programmatically.