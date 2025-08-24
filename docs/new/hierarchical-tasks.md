# Hierarchical Tasks System

TADA's task system is built around a hierarchical structure that replaces the old todos/lists model. This provides unlimited nesting, better organization, and more flexible project management.

## Core Concepts

### Task Hierarchy
- **Projects** contain **Tasks**
- **Tasks** can contain **Sub-tasks** 
- **Sub-tasks** can contain their own **Sub-tasks**
- No artificial limits on nesting depth (configurable per project)

### Replacing Todos + Lists
The old system had separate concepts:
- ❌ **Todos**: Individual items
- ❌ **Lists**: Collections of todos

The new system unifies everything:
- ✅ **Tasks**: Everything is a task with optional parent/children

## Database Structure

### Tasks Table
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,                    -- UUIDv7
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,  -- NULL for top-level
  title TEXT NOT NULL,
  description TEXT,
  checklist TEXT DEFAULT '[]',           -- JSON checklist items
  status TEXT DEFAULT 'pending',         -- From project.settings
  priority TEXT DEFAULT 'medium',        -- Configurable
  due_date DATETIME,
  completed_at DATETIME,
  estimated_hours DECIMAL(10,2),
  position INTEGER DEFAULT 0,            -- For ordering siblings
  tags TEXT DEFAULT '[]',                -- JSON array
  settings TEXT DEFAULT '{}',            -- JSON task-specific settings
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Key Relationships
- `parent_id` creates the hierarchy
- `project_id` maintains project association at all levels
- `position` allows custom ordering within siblings

## Hierarchy Examples

### Simple Structure
```
Project: Mobile App MVP
├── Frontend Development
│   ├── User Authentication
│   ├── Dashboard UI
│   └── Profile Management
├── Backend API
│   ├── User Endpoints
│   ├── Data Validation
│   └── Error Handling
└── Testing & QA
    ├── Unit Tests
    └── Integration Tests
```

### Deep Nesting
```
Project: Website Redesign
└── Discovery & Planning
    ├── Stakeholder Interviews
    │   ├── Schedule interviews
    │   ├── Conduct CEO interview
    │   ├── Conduct CTO interview
    │   └── Compile feedback
    ├── Competitive Analysis
    │   ├── Identify competitors
    │   ├── Feature comparison
    │   └── Design analysis
    └── Requirements Documentation
        ├── Functional requirements
        ├── Technical requirements
        └── Design requirements
```

## Task Operations

### Creating Tasks
```javascript
// Top-level task
const task = {
  project_id: "proj-123",
  parent_id: null,
  title: "Frontend Development",
  status: "pending"
};

// Sub-task
const subtask = {
  project_id: "proj-123", 
  parent_id: "task-456",  // Parent task ID
  title: "User Authentication",
  status: "pending"
};
```

### Moving Tasks
Tasks can be moved within the hierarchy:
- Change `parent_id` to move between parents
- Update `position` to reorder siblings
- `project_id` remains constant (tasks stay in project)

### Bulk Operations
- Complete all sub-tasks when parent completes
- Cascade status changes down the hierarchy
- Aggregate time estimates up the hierarchy
- Bulk tag operations across task trees

## Status Management

### Inheritance Patterns
- **Independent**: Each task manages its own status
- **Cascading**: Parent completion can complete children
- **Blocking**: Parent cannot complete until children complete
- **Aggregated**: Parent status reflects children status

### Configuration Example
```json
{
  "status_inheritance": "independent",
  "completion_cascade": true,
  "blocking_children": false,
  "auto_status_rules": {
    "all_children_done": "completed",
    "any_child_blocked": "blocked"
  }
}
```

## Display Patterns

### Tree View
```
├─ 📁 Frontend Development (3/5 tasks)
│  ├─ ✅ User Authentication
│  ├─ 🔄 Dashboard UI
│  └─ ⏸️ Profile Management
├─ 📁 Backend API (2/3 tasks) 
│  ├─ ✅ User Endpoints
│  ├─ 🔍 Data Validation (under review)
│  └─ ⏸️ Error Handling
└─ 📂 Testing & QA (0/2 tasks)
   ├─ ⏸️ Unit Tests
   └─ ⏸️ Integration Tests
```

### Kanban Board View
Tasks can be flattened for kanban display:
- Show all tasks regardless of hierarchy
- Group by status columns
- Maintain parent-child visual indicators
- Drag-and-drop with hierarchy respect

### List View
Traditional flat list with indentation:
```
□ Frontend Development
  ✓ User Authentication  
  ◐ Dashboard UI
  □ Profile Management
□ Backend API
  ✓ User Endpoints
  ◐ Data Validation
  □ Error Handling  
□ Testing & QA
  □ Unit Tests
  □ Integration Tests
```

## Migration from Todos/Lists

### Data Transformation
Old structure:
```sql
-- Old schema
lists (id, name, project_id)  
todos (id, list_id, title, completed)
```

New structure:
```sql  
-- New schema
tasks (id, project_id, parent_id, title, status)
```

### Migration Process
1. **Convert Lists to Tasks**: Each list becomes a parent task
2. **Convert Todos to Sub-tasks**: Each todo becomes a child task
3. **Preserve Relationships**: List membership becomes parent-child
4. **Update Status**: `completed` boolean becomes status enum
5. **Maintain Order**: Preserve list and todo ordering

### Example Migration
```javascript
// Old: List "Frontend Tasks" with todos
const list = { id: "list-1", name: "Frontend Tasks", project_id: "proj-1" };
const todos = [
  { id: "todo-1", list_id: "list-1", title: "User Auth", completed: false },
  { id: "todo-2", list_id: "list-1", title: "Dashboard", completed: true }
];

// New: Parent task with children
const parentTask = {
  id: "list-1", // Preserve ID
  project_id: "proj-1",
  parent_id: null,
  title: "Frontend Tasks", // From list name
  status: "in_progress"
};

const childTasks = [
  {
    id: "todo-1", // Preserve ID
    project_id: "proj-1", 
    parent_id: "list-1", // Reference parent
    title: "User Auth",
    status: "pending" // From completed: false
  },
  {
    id: "todo-2",
    project_id: "proj-1",
    parent_id: "list-1", 
    title: "Dashboard", 
    status: "completed" // From completed: true
  }
];
```

## Performance Considerations

### Queries
```sql
-- Get task hierarchy for a project
WITH RECURSIVE task_tree AS (
  -- Base case: top-level tasks
  SELECT id, parent_id, title, 0 as level
  FROM tasks 
  WHERE project_id = ? AND parent_id IS NULL
  
  UNION ALL
  
  -- Recursive case: child tasks
  SELECT t.id, t.parent_id, t.title, tt.level + 1
  FROM tasks t
  JOIN task_tree tt ON t.parent_id = tt.id
)
SELECT * FROM task_tree ORDER BY level, position;
```

### Indexing
```sql
-- Optimized indexes for hierarchy queries
CREATE INDEX idx_tasks_project_parent ON tasks(project_id, parent_id);
CREATE INDEX idx_tasks_parent_position ON tasks(parent_id, position);
CREATE INDEX idx_tasks_project_status ON tasks(project_id, status);
```

### Caching Strategies
- Cache task counts per parent
- Cache completion percentages 
- Cache flattened views for kanban boards
- Invalidate caches on hierarchy changes

## API Endpoints

### Get Task Tree
```
GET /api/projects/{id}/tasks?view=tree
```

### Get Flat Task List  
```
GET /api/projects/{id}/tasks?view=flat
```

### Move Task
```
PATCH /api/tasks/{id}/move
{
  "parent_id": "new-parent-id",
  "position": 2
}
```

### Bulk Operations
```
POST /api/tasks/bulk
{
  "action": "complete",
  "task_ids": ["task-1", "task-2", "task-3"],
  "cascade": true
}
```

## Frontend Components

### TaskTree Component
- Recursive rendering of hierarchy
- Expand/collapse functionality  
- Drag-and-drop for reorganization
- Real-time status updates

### TaskItem Component
- Individual task display
- Status indicators
- Progress bars for parents
- Inline editing capabilities

### Integration Points
- Works with existing kanban boards
- Supports gantt chart views
- Compatible with time tracking
- Integrates with search and filters