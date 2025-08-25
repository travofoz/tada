# Tada - Unified Task Management

A hierarchical task management system with AI assistance, built on a unified task architecture where projects are special tasks.

## Architecture

### Unified Task Model
Everything is a task. Projects are simply tasks with `is_project = true`. This eliminates artificial boundaries and enables:

- **Infinite nesting** - Projects within projects, tasks within tasks
- **Consistent API** - Single set of endpoints for all operations
- **Natural hierarchy** - Tasks can be promoted to projects without data migration
- **Simplified codebase** - No duplicate CRUD operations

### Key Features

- 🏗️ **Hierarchical Task Structure** - Unlimited nesting with parent-child relationships
- 🤖 **AI-Powered Estimation** - Smart project breakdown and time estimation
- 🎯 **Flexible Organization** - Board, waterfall, and custom methodologies
- 🔒 **Secure Authentication** - JWT-based auth with bcrypt password hashing  
- 📊 **Rich Analytics** - Project health, burndown charts, velocity tracking
- ♿ **Accessibility First** - Full ARIA support for AI assistant integration
- 🎨 **Multiple Themes** - Beautiful, responsive UI with theme support

## Database Schema

Single unified `tasks` table handles both tasks and projects:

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

## API Design

### Unified Task Operations
```javascript
// Create a task
POST /api/tasks
{ "title": "Fix login bug", "parent_id": "project-123" }

// Create a project (special task)  
POST /api/tasks
{ "title": "E-commerce Platform", "is_project": true, "methodology": "board" }

// Get hierarchical structure
GET /api/tasks/{id}/hierarchy

// Reorder in hierarchy
PATCH /api/tasks/{id}/position
{ "position": 2, "newParentId": "parent-456" }
```

### Legacy Project Endpoints
For backward compatibility, `/api/projects` endpoints exist but query the unified `tasks` table with `is_project = true`.

## Development

### Prerequisites
- Node.js 18+
- SQLite 3

### Setup
```bash
npm install
npm run dev
```

### Authentication
Default user: `tada@meatspace.lol` / `stream shark palace mango`

### Testing
```bash
# Test AI estimation
curl -X POST http://localhost:3700/api/ai/estimate-task \
  -H "Content-Type: application/json" \
  -d '{"description":"Build a todo app"}'

# Test task creation (requires auth)
curl -X POST http://localhost:3700/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Test task","is_project":false}'
```

## Architecture Benefits

### Simplified Data Model
- Single source of truth for hierarchical data
- Eliminates project/task duplication
- Natural parent-child relationships

### Enhanced Flexibility
- Tasks can become projects at any time
- Projects can contain other projects
- Unlimited nesting depth

### Better Performance
- Single table queries
- Efficient CASCADE operations  
- Reduced JOIN complexity

### AI Integration
- Unified data model for AI understanding
- Comprehensive ARIA attributes
- Consistent schema for machine learning

## Documentation

- [Unified Task Architecture](./docs/unified-task-architecture.md) - Complete architectural overview
- [Database Schema](./scripts/schemas/user-schema.sql) - Full database structure
- [API Documentation](./app/api/) - All API endpoint implementations

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Database**: SQLite with better-sqlite3
- **Authentication**: NextAuth.js with custom credentials
- **UI**: Tailwind CSS + shadcn/ui components
- **AI**: Cloudflare Workers AI for estimation
- **Icons**: Lucide React

---

**Unified Task Architecture** - Where every project is a task, and every task can become a project.