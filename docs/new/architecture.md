# TADA Multi-Database Architecture

## Overview

TADA uses a multi-database SQLite architecture to provide scalability, data isolation, and organizational structure. This design supports everything from individual users to large enterprise organizations.

## Database Structure

### 1. System Database (`system.db`)
**Purpose**: Core system configuration, user authentication, and organizations

**Contains**:
- User accounts and authentication
- Organization definitions and billing tiers
- System-wide configuration
- Admin support ticket system
- System notifications
- Organization memberships

**Key Features**:
- Central authentication source
- Organization tier management (free/pro/enterprise)
- Cross-database user references
- Admin tooling and support

### 2. Teams Database (`teams.db`)
**Purpose**: Personal team collaboration (free tier)

**Contains**:
- Personal teams (not owned by organizations)
- Team memberships and roles
- Chat channels and messages
- Team webhooks
- Collaboration features

**Key Features**:
- Free tier collaboration
- Independent of organizations
- Simple team structure

### 3. User Databases (`users/{userId}.db`)
**Purpose**: Individual user's personal projects and tasks

**Contains**:
- Personal projects
- Hierarchical task structure
- Time tracking sessions
- Personal files and attachments
- Comments and activity notes
- Personal webhooks

**Key Features**:
- Complete data ownership
- Hierarchical task management
- Personal productivity tracking
- Privacy by design

### 4. Organization Databases (`orgs/{orgId}.db`)
**Purpose**: Organization-owned teams, projects, and tasks

**Contains**:
- Organization teams
- Organization projects and tasks
- Cross-user collaboration
- Time tracking for billing
- Organization webhooks
- Notifications and activity

**Key Features**:
- Multi-user collaboration
- Organizational hierarchy
- Billing and time tracking
- Team assignment and permissions

### 5. Audit Database (`teams-audit.db`)
**Purpose**: Cross-database change tracking and rollback

**Contains**:
- Change history across all databases
- Rollback operation logs
- User action tracking
- System audit trail

**Key Features**:
- Complete audit trail
- Rollback capabilities
- Cross-database change tracking
- Compliance support

## Cross-Database Relationships

### User References
- All databases reference `system.db users(id)` for user identification
- No duplication of user data across databases
- Consistent user identity across the system

### SQLite ATTACH Queries
For cross-database operations:

```sql
-- Example: Get user's projects across personal and org databases
ATTACH DATABASE 'databases/users/user123.db' AS user_db;
ATTACH DATABASE 'databases/orgs/org456.db' AS org_db;

SELECT 
  'personal' as source,
  name,
  status
FROM user_db.projects
UNION ALL
SELECT 
  'organization' as source,
  name, 
  status
FROM org_db.org_projects
WHERE assigned_team_id IN (
  SELECT team_id FROM org_db.org_team_members WHERE user_id = 'user123'
);
```

## Scaling Strategy

### Vertical Scaling
- SQLite handles up to 281TB per database
- Optimized indexes for performance
- JSON fields for flexible configuration

### Horizontal Scaling
- Each organization gets its own database
- User databases can be distributed
- Independent database growth

### Performance Considerations
- WAL mode for concurrent access
- Pragma optimizations in each database
- Strategic indexing for common queries

## Security Model

### Data Isolation
- Complete separation between organizations
- Personal data in user-specific databases
- No cross-contamination possible

### Access Control
- Database-level permissions
- Application-layer authorization
- Audit trail for all changes

### Backup Strategy
- Individual database backup
- Point-in-time recovery per database
- Cross-database consistency through audit logs

## Configuration System

### Enum Management
All enum values are configurable through JSON settings:

```json
{
  "task_statuses": ["pending", "in_progress", "completed", "blocked"],
  "priorities": ["low", "medium", "high", "urgent"],
  "project_methodologies": ["kanban", "scrum", "waterfall", "hybrid"]
}
```

### System Defaults
Bootstrap script creates sensible defaults that can be customized per organization or project.

## Migration Path

### From Previous Architecture
1. Bootstrap creates new databases
2. Data migration scripts (when needed)
3. API layer abstracts database changes
4. Frontend updates for hierarchical tasks

### Future Extensions
- Additional database types
- Plugin database architecture
- External database connections
- Multi-tenancy support