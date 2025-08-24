# ARIA-Based Component Tooling System

## Concept
Use ARIA attributes for **dual-purpose accessibility + AI tooling** - semantic markup that serves both screen readers and AI tools.

## Implementation Pattern

### Button Components
```html
<button 
  aria-label="Create hierarchical task"
  aria-describedby="Creates task under current project with depth validation"
  data-tool-action="tasks.create"
  data-tool-params="projectId,parentId,title">
  New Task
</button>

<button 
  aria-label="Start timer"
  aria-describedby="Begins time tracking for this task"
  data-tool-action="timer.start"
  data-tool-params="taskId">
  ⏱️ Start
</button>
```

### Modal Components
```html
<div 
  role="dialog" 
  aria-labelledby="create-task-title"
  aria-describedby="Creates hierarchical task with parent validation"
  data-tool-action="modal.createTask"
  data-tool-context="projectId,parentTaskId">
  
  <h2 id="create-task-title">Create New Task</h2>
  <!-- Modal content -->
</div>
```

### Tree/Hierarchy Components
```html
<div 
  role="tree"
  aria-label="Project task hierarchy" 
  aria-describedby="Expandable task tree supporting drag-drop reordering"
  data-tool-context="taskTree"
  data-tool-actions="expand,collapse,reorder,addChild,moveTask">
  
  <div role="treeitem" aria-expanded="true" data-tool-id="task-123">
    <!-- Task content -->
  </div>
</div>
```

### Form Components
```html
<form 
  aria-label="Project creation form"
  aria-describedby="Creates new project with optional team assignment"
  data-tool-action="forms.createProject"
  data-tool-validation="name,description,teamId">
  
  <input 
    aria-label="Project name"
    aria-describedby="Required field for project identification"
    data-tool-field="name"
    data-tool-required="true"
    required>
</form>
```

## AI Parsing Strategy

### ARIA Attributes for AI
- `aria-label` - What the component does
- `aria-describedby` - Detailed behavior description  
- `role` - Component type/interaction pattern
- `aria-controls` - What elements it affects
- `aria-expanded` - Current state for collapsible items

### Custom Data Attributes
- `data-tool-action` - Programmatic action identifier
- `data-tool-params` - Required parameters
- `data-tool-context` - Current context data
- `data-tool-id` - Unique element identifier
- `data-tool-validation` - Form validation rules

## Benefits
- ✅ **Zero overhead** - ARIA already required for accessibility
- ✅ **Self-documenting** - UI explains itself to both humans and AI
- ✅ **Always current** - Updates automatically with component changes
- ✅ **Standards-based** - Proper semantic markup

## AI Tool Integration
The AI can:
1. Parse all interactive elements via ARIA
2. Understand component behavior and state
3. Identify available actions and parameters
4. Execute actions through data-tool attributes
5. Validate inputs using form semantics

## Implementation Priority
1. Task hierarchy tree (expand/collapse/reorder)
2. Modal dialogs (create/edit forms)
3. Action buttons (timers, status changes)
4. Form inputs (validation and submission)
5. Navigation elements (routing and state)

This creates a **complete interface control system** through semantic accessibility markup!