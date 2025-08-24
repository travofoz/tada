# Configuration Templates System

## Overview

TADA uses a flexible template system where all configuration objects are stored as JSON in database tables, allowing dynamic template creation, sharing, and AI-assisted optimization.

## Architecture

### Template Storage
```sql
CREATE TABLE config_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,              -- "Strict Kanban", "TADA Hybrid", "Marketing Board"
  type TEXT NOT NULL,              -- "board_config", "waterfall_config", "notification_config"
  config_json TEXT NOT NULL,       -- The actual JSON configuration
  description TEXT,
  category TEXT,                   -- "system", "user", "ai_generated", "shared"
  created_by_user_id TEXT,
  is_system_default BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Template Types
- `board_config` - Board/Kanban workflow configurations
- `waterfall_config` - Waterfall methodology settings  
- `notification_config` - Notification rules and preferences
- `time_tracking_config` - Time tracking and billing settings
- `project_defaults` - Default project settings
- `team_workflow` - Team-specific workflow rules

## System Default Templates

### Board Templates

**TADA Hybrid (Default)**
```json
{
  "name": "TADA Hybrid",
  "task_statuses": ["backlog", "ready", "in_progress", "review", "done"],
  "default_status": "backlog",
  "wip_limits": { "ready": 10, "in_progress": 5, "review": 3 },
  "enforce_wip_limits": false,
  "allow_multiple_active": true,
  "stage_time_limits": { "ready": 7, "in_progress": 14, "review": 3 },
  "auto_alerts": true,
  "skip_allowed": ["review"],
  "show_cycle_time": true,
  "show_assignee": true,
  "workflow_type": "hybrid"
}
```

**Strict Kanban**
```json
{
  "name": "Strict Kanban",
  "task_statuses": ["backlog", "ready", "in_progress", "review", "done"],
  "default_status": "backlog", 
  "wip_limits": { "ready": 5, "in_progress": 3, "review": 2 },
  "enforce_wip_limits": true,
  "allow_multiple_active": false,
  "pull_system": true,
  "continuous_delivery": true,
  "show_cycle_time": true,
  "show_lead_time": true,
  "auto_alerts": true,
  "workflow_type": "kanban"
}
```

**Strict Scrum**
```json
{
  "name": "Strict Scrum", 
  "task_statuses": ["product_backlog", "sprint_backlog", "in_progress", "review", "done"],
  "default_status": "product_backlog",
  "sprint_length": 14,
  "time_boxing": true,
  "allow_multiple_active": false,
  "story_point_estimation": true,
  "velocity_tracking": true,
  "no_mid_sprint_changes": true,
  "show_burndown": true,
  "workflow_type": "scrum"
}
```

## API Endpoints

### Template Management
```
GET /api/templates?type=board_config          # Browse templates by type
GET /api/templates/{id}                       # Get specific template
POST /api/templates                           # Create new template
PUT /api/templates/{id}                       # Update template
DELETE /api/templates/{id}                    # Delete template
```

### Template Application  
```
POST /api/projects/{id}/apply-template        # Apply template to project
POST /api/templates/reset/{template_name}     # Reset to system default
```

## Usage Patterns

### Project Setup
1. User creates new project
2. System shows available `board_config` templates
3. User selects "Strict Kanban" template
4. Configuration JSON is copied to project settings
5. User can customize from there

### Template Browsing
```javascript
// Get board templates when user is configuring workflow
const templates = await fetch('/api/templates?type=board_config');

// Show templates filtered by category
const systemDefaults = templates.filter(t => t.category === 'system');
const userTemplates = templates.filter(t => t.created_by_user_id === userId);
const popularTemplates = templates.sort((a, b) => b.usage_count - a.usage_count);
```

### AI Template Generation
```javascript
// AI analyzes user's workflow patterns and suggests optimizations
const optimizedConfig = await analyzeWorkflowEfficiency(currentConfig);
const newTemplate = await createTemplate({
  name: "AI Optimized - Marketing Flow",
  type: "board_config", 
  config_json: optimizedConfig,
  category: "ai_generated"
});
```

## Template Reset System

### Reset Commands
- `POST /api/templates/reset/tada-hybrid` - Reset project to TADA hybrid defaults
- `POST /api/templates/reset/kanban` - Apply strict Kanban rules
- `POST /api/templates/reset/scrum` - Apply strict Scrum methodology

### Implementation
```javascript
// Reset endpoints apply system templates to user's project
app.post('/api/templates/reset/:templateName', async (req, res) => {
  const template = await getSystemTemplate(templateName);
  const projectId = req.body.projectId;
  
  await updateProjectSettings(projectId, template.config_json);
  res.json({ applied: template.name, config: template.config_json });
});
```

## Benefits

### For Users
- **Easy Discovery**: Browse templates when setting up workflows
- **Best Practices**: System templates embody proven methodologies
- **Customization**: Start with template, customize to fit needs
- **Consistency**: Teams can share and reuse successful configurations

### For AI Integration  
- **Pattern Recognition**: Analyze successful templates across users
- **Optimization**: Suggest improvements based on workflow efficiency
- **Template Generation**: Create new templates from user behavior patterns
- **Adaptation**: Templates evolve based on usage analytics

### for System Administration
- **Centralized Management**: Admins can create organization-wide templates
- **Version Control**: Templates can be updated and versioned
- **Analytics**: Track which templates are most effective
- **Governance**: Control which templates are available to teams

## Future Enhancements

### Template Marketplace
- Users share successful workflow templates
- Rating and review system for templates
- Template categories and tags for discovery
- Import/export functionality

### AI-Powered Optimization
- Continuous analysis of workflow efficiency
- Automatic template suggestions based on project type
- Seasonal templates (e.g., "Holiday Marketing Campaign")
- Team-specific optimizations

### Advanced Features
- Template inheritance and composition
- A/B testing of different workflow configurations
- Workflow simulation before applying templates
- Integration with external tools (Jira, Asana, etc.)

This template system transforms TADA from a rigid tool into an adaptive platform that learns and evolves with how teams actually work.