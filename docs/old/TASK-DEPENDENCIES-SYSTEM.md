# Task Dependencies System

## Overview
The Task Dependencies System allows users to create relationships between tasks where one task must be completed before another can begin. This enables proper project workflow management and prevents work from starting prematurely.

## Features

### Core Functionality
- **Dependency Creation**: Link tasks where one blocks another from starting
- **Circular Dependency Prevention**: Automatic detection and prevention of circular references
- **Automatic Status Management**: Tasks become "blocked" when dependencies are incomplete
- **Visual Dependency Chain**: Clear visualization of task relationships
- **Real-time Updates**: Automatic status changes when blocking tasks complete

### Dependency Types
- **Blocks Relationship**: Task A must complete before Task B can start
- **Blocked By Relationship**: Task B cannot start until Task A completes

### Status Management
- **Blocked**: Task cannot start due to incomplete dependencies
- **Ready**: All dependencies completed, task can begin
- **Automatic Transitions**: Status changes when dependencies resolve

## API Endpoints

### Get Task Dependencies
```http
GET /api/tasks/[id]/dependencies
```

Returns:
```json
{
  "dependencies": [
    {
      "dependencyId": "uuid",
      "id": "task-uuid",
      "title": "Task Title",
      "status": "completed",
      "priority": "high",
      "estimatedHours": 8
    }
  ],
  "blockedBy": [
    {
      "dependencyId": "uuid", 
      "id": "task-uuid",
      "title": "Blocking Task",
      "status": "in_progress",
      "priority": "urgent",
      "estimatedHours": 16
    }
  ],
  "canStart": false
}
```

### Add Task Dependency
```http
POST /api/tasks/[id]/dependencies
Content-Type: application/json

{
  "dependsOnTaskId": "uuid",
  "type": "blocks"
}
```

### Remove Task Dependency
```http
DELETE /api/tasks/[id]/dependencies/[dependencyId]
```

## Database Schema

### task_dependencies Table
```sql
CREATE TABLE task_dependencies (
  id TEXT PRIMARY KEY,
  blocking_task_id TEXT NOT NULL,  -- Task that must complete first
  blocked_task_id TEXT NOT NULL,   -- Task that cannot start
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT NOT NULL,
  FOREIGN KEY (blocking_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_task_id) REFERENCES todos(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE(blocking_task_id, blocked_task_id)
);
```

## Component Architecture

### TaskDependencies Component
- **Location**: `/components/tasks/task-dependencies.jsx`
- **Purpose**: Main interface for managing task dependencies
- **Features**:
  - Visual dependency chain display
  - Add/remove dependency controls
  - Status indicators for each dependent task
  - Circular dependency prevention

### Key Features
1. **Dependency Visualization**: Clear tree view of task relationships
2. **Status Indicators**: Color-coded icons showing task completion status
3. **Interactive Management**: Easy add/remove dependency controls
4. **Smart Validation**: Prevents circular dependencies and self-references

## Usage Examples

### Creating a Linear Workflow
```
Research Phase → Design Phase → Development → Testing → Deployment
```

Each phase blocks the next, ensuring proper sequence.

### Parallel Work with Convergence
```
Frontend Development ┐
                     ├── Integration Testing → Deployment
Backend Development  ┘
```

Both development tracks must complete before integration can begin.

### Complex Project Dependencies
```
Requirements ── Design ── Frontend ──┐
             └─ API Design ────────────┼── Integration ── Testing ── Deploy
                                     Backend ──┘
```

## Security & Permissions
- Users can only manage dependencies for tasks they have access to
- Project owners have full dependency management rights
- Dependency creators can always remove their own dependencies
- Cross-project dependencies require access to both projects

## Performance Considerations
- Circular dependency checking uses optimized depth-first search
- Dependency queries are indexed for fast retrieval
- Status updates are atomic to prevent race conditions
- Bulk operations minimize database round trips

## Future Enhancements
- **Dependency Templates**: Pre-defined workflow patterns
- **Lag Times**: Configurable delays between dependency completion and task availability
- **Resource Dependencies**: Link tasks based on shared resources
- **Conditional Dependencies**: Dependencies that only apply under certain conditions