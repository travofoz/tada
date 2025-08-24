# Template System API Documentation

## Overview

The template system provides safe configuration management for TADA projects with conflict resolution and data protection. Templates store workflow configurations as JSON objects with automatic safety analysis.

## Template APIs

### Browse Templates
**GET** `/api/templates`
- `type` (required): Template type (board_config, waterfall_config, etc.)
- `category` (optional): Filter by system, user, ai_generated, shared
- `includeUsage` (optional): Include usage statistics
- `limit` (optional): Maximum results

### Get Template Details  
**GET** `/api/templates/{id}`
- Returns complete template with metadata and usage info

### Create Template
**POST** `/api/templates`
- `name`: Template name
- `type`: Template type 
- `config_json`: JSON configuration object
- `description`: Optional description
- `category`: Optional category (defaults to user)

### Update Template
**PUT** `/api/templates/{id}`
- Only template creator can update
- System templates cannot be updated
- Validates JSON configuration

### Delete Template
**DELETE** `/api/templates/{id}`
- Only template creator can delete
- System templates cannot be deleted

### Clone Template
**POST** `/api/templates/{id}` with `action: "clone"`
- Creates copy of any template (including system)
- `newName`: Optional name for clone

## Template Application

### Preview Impact
**POST** `/api/templates/preview-impact`
```json
{
  "templateId": "uuid",
  "projectId": "uuid",
  "teamId": "uuid", // optional
  "orgId": "uuid"   // optional
}
```

Returns impact analysis:
- `safe_changes`: UI/cosmetic changes that can be applied without risk
- `breaking_changes`: Changes affecting existing task data
- `task_impact`: Which tasks would be affected
- `suggested_status_mapping`: Intelligent status migration suggestions
- `recommendation`: Whether safe to apply or requires confirmation

### Apply Template
**POST** `/api/templates/apply`

**Safe Mode** (cosmetic changes only):
```json
{
  "templateId": "uuid",
  "projectId": "uuid", 
  "safeOnly": true
}
```

**Full Mode** (with data migration):
```json
{
  "templateId": "uuid",
  "projectId": "uuid",
  "forceApply": true,
  "statusMapping": {
    "old_status": "new_status"
  }
}
```

### Reset to System Template
**POST** `/api/templates/reset/{templateName}`
- `templateName`: tada-hybrid, kanban, scrum, simple
- `projectId`: Target project
- Instantly resets project to proven methodology defaults

### Popular Templates
**GET** `/api/templates/popular`
- `type`: Template type
- `limit`: Max results (default 10)
- Returns most-used templates for discovery

## Safety System

### Safe Changes (Applied Automatically)
- UI display options: `show_cycle_time`, `show_assignee`, `show_due_dates`
- Notification preferences: `auto_alerts`
- Visual settings: `show_estimates`, `show_burndown`

### Breaking Changes (Require Confirmation)
- `task_statuses`: Affects existing task data
- `default_status`: Could invalidate existing tasks  
- `workflow_type`: Changes board behavior fundamentally
- `sprint_length`: Affects sprint calculations
- `time_boxing`: Changes workflow rules

## Usage Patterns

### New Project Setup
```javascript
// Browse available templates
const templates = await fetch('/api/templates?type=board_config&category=system');

// Apply chosen template (no existing data)
await fetch('/api/templates/apply', {
  method: 'POST',
  body: JSON.stringify({
    templateId: 'chosen-template-id',
    projectId: 'new-project-id'
  })
});
```

### Existing Project Safe Updates
```javascript
// Preview changes first
const impact = await fetch('/api/templates/preview-impact', {
  method: 'POST', 
  body: JSON.stringify({
    templateId: 'template-id',
    projectId: 'existing-project-id'
  })
}).then(r => r.json());

// Apply only safe changes
if (impact.config_analysis.safe_changes) {
  await fetch('/api/templates/apply', {
    method: 'POST',
    body: JSON.stringify({
      templateId: 'template-id',
      projectId: 'existing-project-id',
      safeOnly: true
    })
  });
}
```

### Configuration Reset with Data Migration
```javascript
// Preview impact and get suggestions
const impact = await fetch('/api/templates/preview-impact', {
  method: 'POST',
  body: JSON.stringify({
    templateId: 'strict-kanban-template-id', 
    projectId: 'project-id'
  })
}).then(r => r.json());

// User reviews suggested mappings in UI, then applies
const statusMapping = impact.task_impact.suggested_status_mapping;

await fetch('/api/templates/apply', {
  method: 'POST',
  body: JSON.stringify({
    templateId: 'strict-kanban-template-id',
    projectId: 'project-id', 
    forceApply: true,
    statusMapping: statusMapping
  })
});
```

### Quick Reset to System Defaults
```javascript
// Instant reset to TADA Hybrid methodology
await fetch('/api/templates/reset/tada-hybrid', {
  method: 'POST',
  body: JSON.stringify({
    projectId: 'project-id'
  })
});
```

## Error Handling

- `STATUS_MAPPING_REQUIRED`: Breaking changes detected, provide status mapping
- `BREAKING_CHANGES_DETECTED`: Cannot apply in safe-only mode
- `CONFIRMATION_REQUIRED`: Breaking changes need explicit confirmation
- Template not found, access denied, validation errors return appropriate HTTP status codes

## Integration with Audit System

All template applications are automatically logged in the audit system. Users can:
- View history of configuration changes
- Revert to any previous configuration instantly  
- Experiment safely knowing they can undo changes
- Track who applied what template when

This creates a fearless configuration environment where users can try different workflow approaches without risk of data loss.