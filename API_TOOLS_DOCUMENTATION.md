# TADA API Tools Documentation

## Overview

The TADA application provides 80 AI-accessible tools across 42 API endpoints, enabling comprehensive automation and control of the project management platform through Large Language Models (LLMs).

## Statistics

- **42 API files** with @tool annotations (100% coverage)
- **80 total @tool methods** documented
- **100% coverage** of business functionality (only NextAuth framework route excluded)
- **Perfect JSDoc compliance** with accurate parameter types and return values

## Tool Categories

### Core Project Management
- `getProjects` - List projects with filtering and sorting
- `createProject` - Create new projects
- `updateProject` - Modify project details
- `deleteProject` - Remove projects
- `getProjectAnalytics` - Advanced project metrics and burndown charts
- `createProjectFromTemplate` - Generate projects from predefined templates

### Task Management & Dependencies
- `getTasks` - List tasks with comprehensive filtering
- `createTask` - Create new tasks with full metadata
- `updateTask` - Modify task properties
- `deleteTask` - Remove tasks
- `getProjectTasks` - Get all tasks for a specific project
- `getTaskHierarchy` - Get complete task hierarchy with all descendants
- `getSubtasks` - Get direct child tasks of a parent task
- `createSubtask` - Create new subtask under a parent task
- `updateTaskPosition` - Reorder tasks in hierarchy with drag-and-drop support
- `getTaskDependencies` - View task blocking relationships
- `createTaskDependency` - Add task dependencies
- `removeTaskDependency` - Remove blocking relationships

### Time Tracking & Productivity
- `getTimeSessions` - Retrieve time tracking data with statistics
- `createTimeSession` - Manual time entry
- `getRunningTimer` - Get active timers
- `startTimer` - Start task-specific timers
- `stopTimer` - Stop timers and create time sessions

### Team Collaboration
- `getTeams` - List user teams
- `createTeam` - Create new teams
- `updateTeam` - Modify team settings
- `deleteTeam` - Remove teams
- `getTeamChannels` - List team chat channels
- `createTeamChannel` - Create new chat channels
- `getTeamInvitations` - View pending team invitations
- `sendTeamInvitation` - Invite users to teams

### Real-time Communication
- `getChatChannels` - List available chat channels
- `createChatChannel` - Create new channels
- `getChatMessages` - Retrieve channel messages
- `sendChatMessage` - Send messages to channels
- `updateChatMessage` - Edit existing messages
- `deleteChatMessage` - Remove messages
- `getMessage` - Get specific messages
- `editMessage` - Modify individual messages
- `deleteMessage` - Remove individual messages
- `getMessageReactions` - View message reactions
- `addMessageReaction` - Add emoji reactions

### File & Asset Management
- `uploadFile` - Upload files with metadata
- `getFiles` - List files with filtering
- `downloadFile` - Serve file content
- `deleteFile` - Remove files

### Organization Management
- `getOrganizations` - List organizations for current user
- `createOrganization` - Create new organization
- `getOrganization` - Get organization details with membership info
- `updateOrganization` - Update organization settings
- `deleteOrganization` - Deactivate organization (soft delete)
- `getOrganizationMembers` - List organization members
- `addOrganizationMember` - Add member to organization
- `getOrganizationMember` - Get specific member details
- `updateOrganizationMember` - Update member role or permissions
- `removeOrganizationMember` - Remove member from organization

### User & Administration
- `registerUser` - Create new user accounts
- `getAllUsers` - List system users (admin only)
- `createUser` - Admin user creation with temp passwords
- `updateUserAdmin` - Admin user modifications
- `deleteUserAdmin` - Admin user removal

### Knowledge & Analytics
- `getClipboardItems` - Retrieve saved snippets
- `createClipboardItem` - Save new snippets
- `getClipboardItem` - Get specific snippets
- `updateClipboardItem` - Modify snippets
- `deleteClipboardItem` - Remove snippets
- `useClipboardItem` - Track snippet usage

### Advanced Features
- `universalSearch` - Search across all content types
- `getActivities` - Retrieve activity logs
- `getSwotAnalysis` - Strategic analysis tools
- `createSwotAnalysis` - Generate SWOT data
- `updateSwotItem` - Modify SWOT entries
- `deleteSwotItem` - Remove SWOT entries
- `estimateTaskWithAI` - AI-powered project estimation

### Notifications & Webhooks
- `getNotifications` - List user notifications
- `markNotificationRead` - Update notification status
- `deleteNotification` - Remove notifications
- `getWebhooks` - List configured webhooks
- `createWebhook` - Setup new webhook endpoints
- `updateWebhook` - Modify webhook settings
- `deleteWebhook` - Remove webhook configurations

### Invitation System
- `getInvitationDetails` - View invitation information
- `acceptInvitation` - Join teams via invitation
- `rejectInvitation` - Decline team invitations

## Parameter Standards

### Common Parameters
- `[teamId]` - Team context for multi-tenant operations
- `[orgId]` - Organization context for enterprise features
- `[limit]` - Result pagination limit
- `[orderBy]` - Field for sorting results
- `[direction]` - Sort direction (asc, desc)

### Filtering Parameters
- `[status]` - Filter by status (active, completed, archived)
- `[priority]` - Filter by priority (low, medium, high, urgent)
- `[startDate]` - Date range filtering start
- `[endDate]` - Date range filtering end

### Parameter Types
- `{string}` - Text values, IDs, names
- `{number}` - Numeric values, counts, IDs
- `{boolean}` - True/false flags
- `{string[]}` - Arrays of strings (tags, emails)
- `{Object}` - Complex data structures

## Authentication

All tools require authentication via NextAuth.js sessions, except:
- `registerUser` - Public registration endpoint
- `getInvitationDetails` - Public invitation viewing
- `estimateTaskWithAI` - Public demo estimation (with rate limiting)

## Return Value Standards

### Success Responses
- Single entities: `{ item: Object, message?: string }`
- Collections: `{ items: Array, total: number }`
- Operations: `{ message: string, result?: Object }`

### Error Responses
- `401` - Unauthorized (no session)
- `403` - Forbidden (insufficient permissions)
- `404` - Not found (invalid IDs)
- `400` - Bad request (validation errors)
- `500` - Internal server error

## Multi-tenant Architecture

The system supports three contexts:
1. **User Context** - Personal data and projects
2. **Team Context** - Team-shared resources
3. **Organization Context** - Enterprise-wide resources

Most tools accept optional `teamId` and `orgId` parameters to specify context.

## AI Integration Best Practices

1. **Parameter Validation** - All required parameters are clearly marked
2. **Context Awareness** - Use teamId/orgId for multi-tenant operations
3. **Error Handling** - Tools provide clear error messages for debugging
4. **Pagination** - Use limit parameters for large datasets
5. **Filtering** - Leverage filtering parameters to reduce response sizes

## Security Features

- **Authentication Required** - All business operations require valid sessions
- **Access Control** - Team/org context prevents unauthorized access
- **Parameter Validation** - All inputs validated at service layer
- **SQL Injection Prevention** - Parameterized queries throughout
- **Audit Logging** - All operations automatically logged

## Integration Examples

### Project Creation with Tasks
```javascript
// 1. Create project
const project = await createProject({
  name: "Website Redesign",
  description: "Complete website overhaul",
  methodology: "kanban"
});

// 2. Create tasks
await createTask({
  title: "Design mockups",
  projectId: project.id,
  priority: "high",
  estimatedHours: 16
});
```

### Time Tracking Workflow
```javascript
// 1. Start timer
await startTimer({
  todoId: "task-123",
  description: "Working on login page"
});

// 2. Stop timer (creates time session)
await stopTimer({
  todoId: "task-123",
  hourlyRate: 75
});
```

### Team Collaboration Setup
```javascript
// 1. Create team
const team = await createTeam({
  name: "Design Team",
  description: "UI/UX specialists"
});

// 2. Create chat channel
await createTeamChannel({
  slug: team.slug,
  name: "general",
  description: "General team discussion"
});

// 3. Send invitations
await sendTeamInvitation({
  slug: team.slug,
  email: "designer@company.com",
  role: "member"
});
```

### Organization Management Setup
```javascript
// 1. Create organization
const org = await createOrganization({
  name: "Acme Corporation",
  description: "Enterprise project management"
});

// 2. Add organization members
await addOrganizationMember({
  orgId: org.id,
  userId: "user-123",
  role: "admin"
});

// 3. Get organization hierarchy
const members = await getOrganizationMembers({
  orgId: org.id,
  role: "admin"
});
```

### Hierarchical Task Management
```javascript
// 1. Create parent task
const parentTask = await createTask({
  title: "Website Redesign",
  projectId: "proj-123",
  description: "Complete website overhaul"
});

// 2. Create subtasks
await createSubtask({
  parentId: parentTask.id,
  title: "Design mockups",
  priority: "high"
});

await createSubtask({
  parentId: parentTask.id,
  title: "Frontend development",
  priority: "medium"
});

// 3. Get complete hierarchy
const hierarchy = await getTaskHierarchy({
  taskId: parentTask.id
});

// 4. Reorder subtasks
await updateTaskPosition({
  taskId: "subtask-123",
  position: 0, // Move to first position
  newParentId: parentTask.id
});
```

This comprehensive tool system enables full automation and control of the TADA platform through AI assistants, supporting everything from basic CRUD operations to complex project management workflows with hierarchical task structures and multi-level organization management.