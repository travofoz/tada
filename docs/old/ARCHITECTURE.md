# Tada Feature Planning & Phases

## Current State
- ✅ Authentication system  
- ✅ Theme system with 35+ themes
- ✅ Dashboard layout with collapsible sidebar
- ✅ Basic user management
- ✅ Legal pages (terms, privacy)

## Feature Brainstorm & Requirements

### Time Tracking System
**Core Flow**: 
- Create task → Choose "one off" or "create new list" 
- Each task or entire list can have time tracking
- Configurable behavior when starting new timer while one is running
- Rate configuration (hourly billing)
- Dashboard shows running timers with badges/indicators

### Rich Content & File Management  
- Markdown editor for task/list notes
- Image insertion and tables support
- File upload system (local storage)
- File attachments to tasks/lists
- Basic file browser/manager

### Team Collaboration
- Adhoc team creation (invitation-based)
- @username mentions in comments
- #hashtag regular tags  
- Visibility controls (private/team/public)
- Task/list sharing with commenting permissions

### Webhook & Automation System
- +webhook triggers for custom actions
- !commands (!start timer, !stop timer)
- Event-driven webhooks (task complete, time logged)
- Incoming webhooks (create tasks from external systems)
- Support all HTTP methods, auth strategies, data formats
- Interactive configuration wizard

### Analytics & Gamification
- Personal productivity metrics
- Team/project/list-level analytics  
- Achievement badges (GitHub-style)
- Time/cost reporting for freelancers

### Additional Features
- Calendar integration
- Export functionality
- Public sharing capabilities

## Development Phases (Priority Order)

### Phase 1: Enhanced Task Management + Time Tracking
**Goal**: Make it useful for individual freelancers/small teams

**Features**:
- Enhanced task CRUD with descriptions
- Time tracking with start/stop/rates
- Running timer indicators on dashboard  
- Basic file attachments
- Personal time reports

**Database additions**: 
- Enhanced tasks table
- Time sessions table
- Running timers table  
- Files table

### Phase 2: Rich Content + Basic Teams
**Goal**: Better collaboration and documentation

**Features**:
- Markdown editor for task notes
- Team creation and invitations
- Basic permissions (owner/member)
- Comments on tasks
- @mentions in comments

**Database additions**:
- Teams and team_members tables
- Comments table with mentions
- Enhanced content fields

### Phase 3: Automation + Webhooks  
**Goal**: Integration and automation

**Features**:
- Basic webhook system (outgoing)
- Command parsing (!start, !stop)
- Event triggers (task complete → webhook)
- Incoming webhook endpoints
- Basic webhook configuration

**Database additions**:
- Webhooks and webhook_events tables
- Activity/event log system

### Phase 4: Advanced Features
**Goal**: Full-featured platform

**Features**:
- Advanced analytics dashboard
- Achievement system
- Calendar views
- Export functionality
- Public sharing

**Database additions**:
- Analytics and achievements tables
- Stats aggregation system

## Questions Before We Start Phase 1:

1. **Current database**: Should we enhance the existing users/tasks tables, or start fresh schema?

2. **Time tracking UX**: Where should the "start timer" button live? Task cards? Dedicated timer widget?

3. **File storage**: Simple uploads to `/uploads` folder, or more structured?

4. **Immediate priority**: What's the most important feature you want to use first?

Should we start implementing Phase 1, or do you want to refine the phases first?

### Phase 1: Core Task Management (Current + Extensions)
- Enhanced task/list CRUD
- Time tracking with rates
- Basic file attachments
- Rich markdown editor
- Personal analytics dashboard

### Phase 2: Team Collaboration
- Team creation and invitations
- User permissions and roles
- Comments and mentions (@user)
- Sharing and visibility controls
- Team analytics

### Phase 3: Automation & Webhooks
- Webhook configuration system
- Event triggers (task complete, time logged, etc.)
- Incoming webhooks for task creation
- Command system (!commands)
- Integration wizard

### Phase 4: Advanced Features
- Calendar integration
- Export functionality
- Achievement badges
- Advanced analytics
- Public sharing

## Database Schema

### Core Entities

#### Users (Enhanced)
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user', -- admin, user
  hourly_rate DECIMAL(10,2), -- for time tracking
  timezone TEXT DEFAULT 'UTC',
  preferences JSON, -- time tracking defaults, notifications, etc.
  storage_used INTEGER DEFAULT 0, -- in bytes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Teams
```sql
CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  owner_id TEXT NOT NULL REFERENCES users(id),
  storage_used INTEGER DEFAULT 0,
  storage_limit INTEGER DEFAULT 5368709120, -- 5GB in bytes
  settings JSON, -- team-wide defaults
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Team Members
```sql
CREATE TABLE team_members (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT DEFAULT 'member', -- owner, admin, member, viewer
  invited_by TEXT REFERENCES users(id),
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_id, user_id)
);
```

#### Projects/Lists (Enhanced)
```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  owner_id TEXT NOT NULL REFERENCES users(id),
  team_id TEXT REFERENCES teams(id), -- NULL for personal projects
  visibility TEXT DEFAULT 'private', -- private, team, public
  color TEXT,
  hourly_rate DECIMAL(10,2), -- override user rate
  track_time BOOLEAN DEFAULT FALSE,
  settings JSON, -- project-specific settings
  archived BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Tasks (Enhanced)
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT, -- markdown content
  project_id TEXT REFERENCES projects(id),
  owner_id TEXT NOT NULL REFERENCES users(id),
  assigned_to TEXT REFERENCES users(id),
  status TEXT DEFAULT 'todo', -- todo, in_progress, completed, archived
  priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
  due_date DATETIME,
  estimated_hours DECIMAL(10,2),
  hourly_rate DECIMAL(10,2), -- override project/user rate
  track_time BOOLEAN DEFAULT FALSE,
  tags JSON, -- array of tags
  position INTEGER, -- for ordering
  parent_task_id TEXT REFERENCES tasks(id), -- for subtasks
  completed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Time Tracking

#### Time Sessions
```sql
CREATE TABLE time_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  task_id TEXT REFERENCES tasks(id),
  project_id TEXT REFERENCES projects(id),
  description TEXT,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  duration INTEGER, -- in seconds, calculated
  hourly_rate DECIMAL(10,2),
  billable BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Running Timers
```sql
CREATE TABLE running_timers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  task_id TEXT REFERENCES tasks(id),
  project_id TEXT REFERENCES projects(id),
  description TEXT,
  start_time DATETIME NOT NULL,
  hourly_rate DECIMAL(10,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id) -- one timer per user
);
```

### Files & Attachments

#### Files
```sql
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_path TEXT NOT NULL, -- local storage path
  uploaded_by TEXT NOT NULL REFERENCES users(id),
  task_id TEXT REFERENCES tasks(id),
  project_id TEXT REFERENCES projects(id),
  comment_id TEXT REFERENCES comments(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Collaboration

#### Comments
```sql
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL, -- markdown
  author_id TEXT NOT NULL REFERENCES users(id),
  task_id TEXT REFERENCES tasks(id),
  project_id TEXT REFERENCES projects(id),
  parent_id TEXT REFERENCES comments(id), -- for replies
  mentions JSON, -- array of user IDs mentioned
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Activity Log
```sql
CREATE TABLE activity_log (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL, -- created, updated, completed, commented, etc.
  entity_type TEXT NOT NULL, -- task, project, comment, etc.
  entity_id TEXT NOT NULL,
  metadata JSON, -- action-specific data
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Webhooks

#### Webhook Endpoints
```sql
CREATE TABLE webhooks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  method TEXT DEFAULT 'POST', -- GET, POST, PUT, etc.
  headers JSON, -- custom headers
  auth_type TEXT, -- none, basic, bearer, api_key, oauth
  auth_config JSON, -- auth configuration
  active BOOLEAN DEFAULT TRUE,
  owner_id TEXT NOT NULL REFERENCES users(id),
  team_id TEXT REFERENCES teams(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Webhook Events
```sql
CREATE TABLE webhook_events (
  id TEXT PRIMARY KEY,
  webhook_id TEXT NOT NULL REFERENCES webhooks(id),
  event_type TEXT NOT NULL, -- task.created, task.completed, time.started, etc.
  conditions JSON, -- filtering conditions
  payload_template JSON, -- custom payload structure
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Webhook Logs
```sql
CREATE TABLE webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT NOT NULL REFERENCES webhooks(id),
  event_type TEXT NOT NULL,
  payload JSON,
  response_status INTEGER,
  response_body TEXT,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Analytics & Achievements

#### User Stats
```sql
CREATE TABLE user_stats (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  stat_date DATE NOT NULL,
  tasks_completed INTEGER DEFAULT 0,
  time_tracked INTEGER DEFAULT 0, -- in seconds
  projects_created INTEGER DEFAULT 0,
  comments_made INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, stat_date)
);
```

#### Achievements
```sql
CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT,
  condition_type TEXT NOT NULL, -- tasks_completed, time_tracked, streak, etc.
  condition_value INTEGER NOT NULL,
  points INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_achievements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  achievement_id TEXT NOT NULL REFERENCES achievements(id),
  earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, achievement_id)
);
```

## API Design Principles

### REST Endpoints
```
/api/v1/tasks
/api/v1/projects
/api/v1/time-sessions
/api/v1/webhooks
/api/v1/teams
/api/v1/analytics
```

### Real-time Updates
- Server-Sent Events for live timer updates
- WebSocket connections for team collaboration
- Push notifications for mentions and assignments

### Command System
Commands will be parsed from comments and task descriptions:
- `!start timer [description]` - Start time tracking
- `!stop timer` - Stop time tracking  
- `@username` - Mention user
- `#tag` - Add tag
- `+webhook` - Trigger custom webhook

## Next Steps

1. **Phase 1 Implementation**: Start with enhanced task management and time tracking
2. **Database Migration System**: Prepare for SQLite → PostgreSQL transition
3. **File Upload System**: Local storage with size limits
4. **Rich Editor Integration**: TipTap or similar for markdown editing
5. **Basic Analytics Dashboard**: Personal productivity metrics

Ready to start implementing Phase 1?