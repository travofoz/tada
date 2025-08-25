# Ownership and Access Control Model

## Hierarchical Ownership Structure

### Core Principle: Users Own Everything
- **Users** are the ultimate owners of all resources
- **Teams** provide access/collaboration but don't own resources
- Ownership transfer requires explicit acceptance/rejection by receiving party

### Resource Hierarchy
All resources can belong to any other resource type, creating flexible hierarchies:

#### Tasks
- Can belong to: **Task**, **List**, **Project**, or **User**
- Examples:
  - Subtask → Parent Task → Project → User
  - Task → List → User  
  - Task → User (direct)

#### Lists  
- Can belong to: **Task**, **List**, **Project**, or **User**
- Examples:
  - Checklist → Parent Task → Project → User
  - Sub-list → Parent List → User
  - List → Project → User
  - List → User (direct)

#### Projects
- Can belong to: **Task**, **List**, **Project**, or **User** 
- Examples:
  - Sub-project → Parent Project → User
  - Project → Task (project as deliverable) → User
  - Project → List → User
  - Project → User (direct)

### Ownership Transfer System

#### Transfer Process
1. **Initiation**: Current owner requests transfer to target user
2. **Notification**: Target user receives ownership transfer request
3. **Decision**: Target user must explicitly accept/reject
4. **Completion**: If accepted, ownership transfers completely

#### User Transfer Preferences
Users can configure automatic responses:
- **Always Accept**: Auto-accept all ownership transfers
- **Always Deny**: Auto-reject all ownership transfers  
- **Prompt**: Manual decision required (default)
- **Conditional Rules**: Accept/deny based on criteria (sender, resource type, etc.)

### Team Access Model

#### Access vs Ownership
- **Teams provide access/collaboration** to resources
- **Teams do NOT own resources** - only users can own
- Team members gain permissions based on:
  - Team role (admin, member, viewer)
  - Resource-specific permissions
  - Owner-granted access levels

#### Access Levels
- **Owner**: Full control (only the owning user)
- **Admin**: Manage + transfer ownership
- **Editor**: Modify content/settings
- **Viewer**: Read-only access
- **Commenter**: Read + comment only

### Implementation Implications

#### Database Design
- All resources have `owner_user_id` field (never null)
- Parent relationships via `parent_id` + `parent_type`
- Team access via junction tables with permissions
- Transfer history tracked for audit

#### UI/UX Considerations
- Clear ownership indicators throughout interface
- Transfer requests in notification system
- Team access separate from ownership display
- Inheritance visualization for nested resources

## Examples

### Complex Hierarchy Example
```
User: Alice
├── Project: "Website Redesign" 
    ├── List: "Design Phase"
    │   ├── Task: "Create wireframes"
    │   └── Task: "Design mockups"
    ├── Task: "Client Review Meeting"
    └── Sub-project: "Mobile App"
        └── List: "Development Tasks"
            ├── Task: "Setup React Native"
            └── Task: "Implement login"
```

### Ownership Transfer Example
```
1. Alice owns Project "Website Redesign"
2. Alice transfers to Bob
3. Bob receives notification
4. Bob accepts → Bob now owns entire hierarchy
5. All nested resources (lists, tasks, sub-projects) now belong to Bob
```

### Team Access Example  
```
Project: "Website Redesign" (owned by Alice)
Team: "Design Team" 
├── Alice (Owner + Team Admin)
├── Bob (Team Member - Editor access)  
├── Carol (Team Member - Viewer access)
└── Dave (Team Member - Commenter access)
```

## Blocking/Dependency System

### Cross-Resource Dependencies
Resources can be blocked by any other resource type:

#### "Can't Complete Until" Relationships
- **Task** blocked by → Task, List, Project, or User action
- **List** blocked by → Task, List, Project, or User action  
- **Project** blocked by → Task, List, Project, or User action

#### Examples
```
Task: "Deploy to production" 
├── Blocked by: Task "Complete code review"
├── Blocked by: List "QA Testing Checklist" 
└── Blocked by: Project "Security Audit"

Project: "Website Launch"
├── Blocked by: Task "Get client approval"
├── Blocked by: List "Pre-launch checklist"
└── Blocked by: Project "Payment Gateway Integration"

List: "Marketing Campaign"
├── Blocked by: Task "Finalize budget"
└── Blocked by: Project "Brand Guidelines Update"
```

#### Implementation
- `blocked_by_id` + `blocked_by_type` fields on all resources
- Multiple blocking relationships via junction table
- Cascade resolution when blocking item is completed
- Visual dependency chains in UI
- Auto-notifications when blocking items are resolved

## Future Considerations

- **Partial Ownership Transfer**: Transfer only specific sub-resources
- **Shared Ownership**: Multiple users as co-owners
- **Organizational Ownership**: Resources owned by organization entities
- **Time-based Access**: Temporary access permissions
- **Conditional Transfers**: Automated transfers based on rules/triggers
- **Smart Dependencies**: Auto-suggest blocking relationships based on content/context
- **Dependency Visualization**: Gantt charts and network diagrams for complex dependency chains