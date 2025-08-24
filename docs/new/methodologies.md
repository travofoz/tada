# Project Methodologies

TADA supports three primary project methodologies: **Kanban**, **Waterfall**, and **Custom**. Each methodology provides specific task statuses and workflow patterns.

## Kanban

**Philosophy**: Continuous flow with visual work management.

**Default Task Statuses**:
- `backlog` - Items waiting to be prioritized
- `to_do` - Ready for work
- `in_progress` - Currently being worked on
- `review` - Under review/testing
- `done` - Completed work

**Key Features**:
- Visual board layout
- Work-in-progress (WIP) limits
- Continuous delivery
- Pull-based workflow
- Flexible prioritization

**Best For**:
- Ongoing maintenance projects
- Support and operational tasks
- Teams that need flexibility
- Continuous improvement processes

**Example Configuration**:
```json
{
  "task_statuses": ["backlog", "to_do", "in_progress", "review", "done"],
  "default_status": "backlog",
  "max_task_depth": 3,
  "wip_limits": {
    "in_progress": 3,
    "review": 2
  }
}
```

## Waterfall

**Philosophy**: Sequential phases with clear gates and dependencies.

**Default Task Statuses**:
- `not_started` - Phase not yet begun
- `in_progress` - Phase currently active
- `completed` - Phase finished
- `blocked` - Phase blocked by dependencies
- `cancelled` - Phase cancelled/skipped

**Key Features**:
- Sequential phase execution
- Clear milestone gates
- Dependency management
- Documentation-heavy
- Predictable timelines

**Best For**:
- Large, complex projects with clear requirements
- Projects with regulatory compliance
- Fixed-scope, fixed-timeline projects
- Teams that need predictability

**Example Configuration**:
```json
{
  "task_statuses": ["not_started", "in_progress", "completed", "blocked", "cancelled"],
  "default_status": "not_started",
  "max_task_depth": 5,
  "enforce_sequential": true,
  "require_phase_completion": true
}
```

## Custom

**Philosophy**: Organization-specific workflows tailored to unique needs.

**Configurable Elements**:
- Custom status names and meanings
- Workflow transitions
- Approval processes
- Integration points
- Business-specific terminology

**Key Features**:
- Fully customizable statuses
- Custom workflow rules
- Industry-specific terminology
- Flexible depth and hierarchy
- Integration with existing tools

**Best For**:
- Organizations with established processes
- Industry-specific workflows
- Complex approval processes
- Integration with legacy systems

**Example Configuration**:
```json
{
  "task_statuses": ["intake", "triage", "assigned", "development", "testing", "staging", "production", "closed"],
  "default_status": "intake",
  "max_task_depth": 4,
  "custom_fields": {
    "severity": ["low", "medium", "high", "critical"],
    "client_priority": ["standard", "premium", "enterprise"]
  },
  "approval_required": ["testing", "production"],
  "auto_transitions": {
    "development": "testing"
  }
}
```

## Methodology Selection

### During Project Creation
Users can select methodology when creating a project. The system will:
1. Apply default status configurations
2. Set up appropriate task templates
3. Configure workflow rules
4. Enable methodology-specific features

### Methodology Switching
Projects can change methodologies with some considerations:
- Task statuses will be mapped to new methodology
- Incompatible statuses will require manual review
- Workflow rules will be updated
- Historical data is preserved

### Mixed Methodologies
Organizations can use different methodologies across projects:
- Each project maintains its own methodology
- Cross-project reporting aggregates appropriately
- Team members can work across different methodologies
- Consistent user experience across methodologies

## Configuration Management

### System-Level Defaults
Administrators can set organization-wide defaults:
```sql
-- System configuration
INSERT INTO system_config (key, value, description) VALUES 
('default_methodology', '"kanban"', 'Default methodology for new projects'),
('methodology_templates', '{"kanban": {...}, "waterfall": {...}}', 'Methodology templates');
```

### Project-Level Customization
Each project can override system defaults:
```sql
-- Project-specific settings
UPDATE projects 
SET settings = '{"task_statuses": ["custom1", "custom2"], "methodology": "custom"}' 
WHERE id = 'project-uuid';
```

### Organization Policies
Organizations can enforce methodology policies:
- Required methodologies for certain project types
- Approval processes for methodology changes
- Compliance requirements for specific industries
- Integration requirements with external tools

## Methodology Analytics

### Kanban Metrics
- Cycle time (backlog to done)
- Work-in-progress tracking
- Throughput analysis
- Bottleneck identification

### Waterfall Metrics
- Phase completion rates
- Schedule adherence
- Budget variance
- Risk mitigation effectiveness

### Custom Metrics
- Organization-specific KPIs
- Industry benchmarks
- Compliance measurements
- Custom reporting dashboards

## Migration Between Methodologies

### Supported Transitions
1. **Kanban ↔ Custom**: Full bidirectional support
2. **Waterfall ↔ Custom**: Full bidirectional support
3. **Kanban ↔ Waterfall**: Status mapping with user review

### Migration Process
1. **Analysis Phase**: Review current tasks and statuses
2. **Mapping Phase**: Map existing statuses to new methodology
3. **User Review**: Approve status changes and resolve conflicts
4. **Migration**: Apply new methodology and update tasks
5. **Verification**: Ensure data integrity and workflow functionality

### Data Preservation
All historical data is preserved during methodology changes:
- Original status values stored in audit logs
- Migration timestamps recorded
- User actions tracked
- Rollback capability maintained