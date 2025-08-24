import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { projectService } from '@/lib/services/projects';
import { taskService } from '@/lib/services/tasks';

// Template definitions with detailed task structures
const TEMPLATE_DEFINITIONS = {
  'web-app': {
    tasks: [
      { title: 'Project Requirements Gathering', description: 'Define functional and non-functional requirements', phase: 'Planning', priority: 'urgent', hours: 8 },
      { title: 'Technical Architecture Planning', description: 'Design system architecture and technology stack', phase: 'Planning', priority: 'urgent', hours: 12 },
      { title: 'Database Schema Design', description: 'Design database structure and relationships', phase: 'Planning', priority: 'high', hours: 8 },
      { title: 'API Specification', description: 'Define API endpoints and data contracts', phase: 'Planning', priority: 'high', hours: 6 },
      
      { title: 'UI/UX Wireframes', description: 'Create wireframes and user flow diagrams', phase: 'Design', priority: 'high', hours: 16 },
      { title: 'Visual Design System', description: 'Establish colors, typography, and component styles', phase: 'Design', priority: 'medium', hours: 12 },
      { title: 'Responsive Design Specs', description: 'Define mobile and desktop layouts', phase: 'Design', priority: 'medium', hours: 8 },
      
      { title: 'Frontend Project Setup', description: 'Initialize React project with build tools', phase: 'Frontend', priority: 'urgent', hours: 4 },
      { title: 'Component Library Setup', description: 'Create reusable UI components', phase: 'Frontend', priority: 'high', hours: 16 },
      { title: 'Authentication UI', description: 'Build login, register, and profile pages', phase: 'Frontend', priority: 'high', hours: 12 },
      { title: 'Main Dashboard', description: 'Create primary user interface', phase: 'Frontend', priority: 'high', hours: 20 },
      { title: 'Data Management Views', description: 'Build CRUD interfaces for main entities', phase: 'Frontend', priority: 'high', hours: 24 },
      { title: 'State Management', description: 'Implement Redux/Context for app state', phase: 'Frontend', priority: 'medium', hours: 8 },
      { title: 'API Integration', description: 'Connect frontend to backend services', phase: 'Frontend', priority: 'high', hours: 16 },
      { title: 'Error Handling & Loading States', description: 'Implement comprehensive error handling', phase: 'Frontend', priority: 'medium', hours: 8 },
      
      { title: 'Backend Project Setup', description: 'Initialize Node.js/Express server', phase: 'Backend', priority: 'urgent', hours: 6 },
      { title: 'Database Setup', description: 'Configure database and ORM', phase: 'Backend', priority: 'urgent', hours: 8 },
      { title: 'Authentication System', description: 'Implement JWT authentication', phase: 'Backend', priority: 'urgent', hours: 12 },
      { title: 'Core API Endpoints', description: 'Build main business logic APIs', phase: 'Backend', priority: 'high', hours: 24 },
      { title: 'Data Validation', description: 'Add input validation and sanitization', phase: 'Backend', priority: 'high', hours: 8 },
      { title: 'Security Middleware', description: 'Implement security best practices', phase: 'Backend', priority: 'high', hours: 6 },
      
      { title: 'Integration Testing', description: 'Test frontend-backend integration', phase: 'Testing', priority: 'high', hours: 12 },
      { title: 'Performance Testing', description: 'Load testing and optimization', phase: 'Testing', priority: 'medium', hours: 8 },
      { title: 'Deployment Setup', description: 'Configure production deployment', phase: 'Deployment', priority: 'high', hours: 8 }
    ]
  },
  
  'mobile-app': {
    tasks: [
      { title: 'Mobile App Requirements', description: 'Define mobile-specific requirements and constraints', phase: 'Planning', priority: 'urgent', hours: 6 },
      { title: 'Platform Decision', description: 'Choose between native vs cross-platform', phase: 'Planning', priority: 'urgent', hours: 4 },
      { title: 'Technical Architecture', description: 'Design mobile app architecture', phase: 'Planning', priority: 'high', hours: 8 },
      { title: 'Third-party Integrations', description: 'Plan external service integrations', phase: 'Planning', priority: 'medium', hours: 4 },
      { title: 'App Store Requirements', description: 'Review app store guidelines and requirements', phase: 'Planning', priority: 'medium', hours: 3 },
      
      { title: 'Mobile UI/UX Design', description: 'Create mobile-optimized designs', phase: 'Design', priority: 'high', hours: 20 },
      { title: 'Navigation Flow', description: 'Design app navigation and user flows', phase: 'Design', priority: 'high', hours: 8 },
      { title: 'Icon and Asset Creation', description: 'Create app icons and visual assets', phase: 'Design', priority: 'medium', hours: 6 },
      { title: 'Style Guide', description: 'Define mobile app style guide', phase: 'Design', priority: 'medium', hours: 4 },
      { title: 'Accessibility Design', description: 'Ensure designs meet accessibility standards', phase: 'Design', priority: 'medium', hours: 4 },
      { title: 'Loading and Error States', description: 'Design loading indicators and error messages', phase: 'Design', priority: 'medium', hours: 4 },
      { title: 'Onboarding Flow Design', description: 'Create user onboarding experience', phase: 'Design', priority: 'medium', hours: 6 },
      { title: 'Interactive Prototypes', description: 'Build clickable prototypes for testing', phase: 'Design', priority: 'low', hours: 8 },
      
      { title: 'Development Environment Setup', description: 'Configure React Native/Flutter environment', phase: 'Development', priority: 'urgent', hours: 6 },
      { title: 'Project Structure', description: 'Set up app folder structure and organization', phase: 'Development', priority: 'high', hours: 4 },
      { title: 'Navigation Implementation', description: 'Implement app navigation system', phase: 'Development', priority: 'high', hours: 8 },
      { title: 'Authentication Flow', description: 'Build login and registration screens', phase: 'Development', priority: 'high', hours: 12 },
      { title: 'Core Screens Development', description: 'Build main app screens and functionality', phase: 'Development', priority: 'high', hours: 32 },
      { title: 'API Integration', description: 'Connect to backend services', phase: 'Development', priority: 'high', hours: 12 },
      { title: 'Local Storage', description: 'Implement offline data storage', phase: 'Development', priority: 'medium', hours: 8 },
      { title: 'Push Notifications', description: 'Implement push notification system', phase: 'Development', priority: 'medium', hours: 10 },
      { title: 'Camera/Media Integration', description: 'Add camera and media handling', phase: 'Development', priority: 'medium', hours: 8 },
      { title: 'Location Services', description: 'Implement geolocation features', phase: 'Development', priority: 'low', hours: 6 },
      
      { title: 'Unit Testing', description: 'Write unit tests for core functionality', phase: 'Testing', priority: 'high', hours: 12 },
      { title: 'Device Testing', description: 'Test on multiple devices and screen sizes', phase: 'Testing', priority: 'high', hours: 8 },
      { title: 'Performance Optimization', description: 'Optimize app performance and memory usage', phase: 'Testing', priority: 'medium', hours: 6 },
      
      { title: 'App Store Preparation', description: 'Prepare app store listings and assets', phase: 'Deployment', priority: 'high', hours: 8 },
      { title: 'iOS App Submission', description: 'Submit to Apple App Store', phase: 'Deployment', priority: 'high', hours: 4 },
      { title: 'Android App Submission', description: 'Submit to Google Play Store', phase: 'Deployment', priority: 'high', hours: 4 }
    ]
  },

  'ecommerce': {
    tasks: [
      { title: 'E-commerce Requirements', description: 'Define store requirements and features', phase: 'Planning', priority: 'urgent', hours: 8 },
      { title: 'Platform Selection', description: 'Choose e-commerce platform or custom build', phase: 'Planning', priority: 'urgent', hours: 4 },
      { title: 'Payment Gateway Research', description: 'Research and select payment processors', phase: 'Planning', priority: 'high', hours: 4 },
      { title: 'Inventory Management Planning', description: 'Plan inventory tracking system', phase: 'Planning', priority: 'high', hours: 6 },
      { title: 'Shipping Integration Planning', description: 'Plan shipping and logistics integration', phase: 'Planning', priority: 'medium', hours: 4 },
      { title: 'Legal and Compliance Review', description: 'Review legal requirements and compliance', phase: 'Planning', priority: 'medium', hours: 4 }
    ]
  },

  'marketing-campaign': {
    tasks: [
      { title: 'Campaign Goals Definition', description: 'Define campaign objectives and KPIs', phase: 'Strategy', priority: 'urgent', hours: 4 },
      { title: 'Target Audience Research', description: 'Research and define target demographics', phase: 'Strategy', priority: 'urgent', hours: 6 },
      { title: 'Competitor Analysis', description: 'Analyze competitor campaigns and strategies', phase: 'Strategy', priority: 'high', hours: 6 },
      { title: 'Budget Allocation', description: 'Allocate budget across campaign channels', phase: 'Strategy', priority: 'high', hours: 3 }
    ]
  },

  'team-onboarding': {
    tasks: [
      { title: 'Onboarding Checklist Creation', description: 'Create comprehensive onboarding checklist', phase: 'Preparation', priority: 'urgent', hours: 4 },
      { title: 'Documentation Preparation', description: 'Prepare company and role-specific documentation', phase: 'Preparation', priority: 'high', hours: 8 },
      { title: 'Tool Access Setup', description: 'Set up access to necessary tools and systems', phase: 'Preparation', priority: 'high', hours: 3 }
    ]
  },

  // Add abbreviated versions of other templates
  'product-launch': {
    tasks: [
      { title: 'Launch Strategy Development', description: 'Develop comprehensive product launch strategy', phase: 'Planning', priority: 'urgent', hours: 12 },
      { title: 'Market Research', description: 'Conduct market analysis and competitive research', phase: 'Planning', priority: 'high', hours: 16 }
    ]
  },

  'event-planning': {
    tasks: [
      { title: 'Event Concept Development', description: 'Define event concept, theme, and objectives', phase: 'Planning', priority: 'urgent', hours: 6 },
      { title: 'Venue Research and Booking', description: 'Research, evaluate, and book event venue', phase: 'Logistics', priority: 'urgent', hours: 8 }
    ]
  },

  'design-system': {
    tasks: [
      { title: 'Design Audit', description: 'Audit existing design patterns and inconsistencies', phase: 'Audit', priority: 'urgent', hours: 12 },
      { title: 'Style Guide Creation', description: 'Create comprehensive style guide', phase: 'Foundation', priority: 'high', hours: 16 }
    ]
  }
};

/**
 * @tool createProjectFromTemplate
 * @description Create a new project from a predefined template with tasks and dependencies
 * @param {string} templateId - Template identifier (web-app, mobile-app, ecommerce, marketing-campaign, etc.)
 * @param {Object} customizations - Template customizations
 * @param {string} customizations.projectName - Custom project name
 * @param {string} [customizations.description] - Custom project description
 * @param {string} [customizations.startDate] - Project start date (ISO string)
 * @param {boolean} [customizations.includeDependencies] - Whether to create task dependencies
 * @param {boolean} [customizations.includePhases] - Whether to create project phases
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @returns {Object} { project: Object, tasksCreated: number, phasesCreated: number }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { templateId, customizations } = await request.json();
    
    const template = TEMPLATE_DEFINITIONS[templateId];
    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    // Create the project
    const projectId = crypto.randomUUID();
    const now = new Date().toISOString();
    
    database.insert(
      `INSERT INTO projects (id, name, description, owner_user_id, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, 'active', ?, ?)`,
      [
        projectId,
        customizations.projectName || `New ${templateId} Project`,
        customizations.description || '',
        session.user.id,
        now,
        now
      ]
    );

    // Create tasks from template
    const tasks = [];
    let taskOrder = 1;
    
    for (const taskTemplate of template.tasks) {
      const taskId = crypto.randomUUID();
      
      // Calculate due date based on start date and task order
      let dueDate = null;
      if (customizations.startDate) {
        const startDate = new Date(customizations.startDate);
        const daysFromStart = Math.floor(taskOrder / 2) * 7; // Rough weekly spacing
        const taskDueDate = new Date(startDate);
        taskDueDate.setDate(taskDueDate.getDate() + daysFromStart);
        dueDate = taskDueDate.toISOString();
      }

      database.insert(
        `INSERT INTO todos (
          id, title, description, status, priority, estimated_hours, 
          due_date, project_id, user_id, created_at, updated_at, position
        ) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          taskId,
          taskTemplate.title,
          taskTemplate.description,
          taskTemplate.priority,
          taskTemplate.hours,
          dueDate,
          projectId,
          session.user.id,
          now,
          now,
          taskOrder
        ]
      );

      tasks.push({
        id: taskId,
        title: taskTemplate.title,
        phase: taskTemplate.phase,
        priority: taskTemplate.priority,
        estimatedHours: taskTemplate.hours
      });

      taskOrder++;
    }

    // Create task dependencies for sequential phases if requested
    if (customizations.includeDependencies && tasks.length > 1) {
      const phaseGroups = {};
      
      // Group tasks by phase
      tasks.forEach(task => {
        if (!phaseGroups[task.phase]) {
          phaseGroups[task.phase] = [];
        }
        phaseGroups[task.phase].push(task);
      });

      const phases = Object.keys(phaseGroups);
      
      // Create dependencies between phases
      for (let i = 1; i < phases.length; i++) {
        const currentPhase = phaseGroups[phases[i]];
        const previousPhase = phaseGroups[phases[i - 1]];
        
        // Each task in current phase depends on completion of previous phase
        currentPhase.forEach(currentTask => {
          previousPhase.forEach(prevTask => {
            const depId = crypto.randomUUID();
            database.insert(
              'INSERT INTO task_dependencies (id, blocking_task_id, blocked_task_id, created_at, created_by) VALUES (?, ?, ?, ?, ?)',
              [depId, prevTask.id, currentTask.id, now, session.user.id]
            );
          });
        });
      }
    }

    // Create project phases if requested
    if (customizations.includePhases) {
      const phases = [...new Set(tasks.map(t => t.phase))];
      let phaseOrder = 1;
      
      for (const phaseName of phases) {
        const phaseId = crypto.randomUUID();
        database.insert(
          `INSERT INTO project_phases (
            id, name, description, project_id, status, start_date, 
            created_at, updated_at, position
          ) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
          [
            phaseId,
            phaseName,
            `${phaseName} phase for ${customizations.projectName}`,
            projectId,
            customizations.startDate || now,
            now,
            now,
            phaseOrder
          ]
        );
        phaseOrder++;
      }
    }

    // Get the created project with task count
    const project = database.selectOne(
      'SELECT *, (SELECT COUNT(*) FROM todos WHERE project_id = ?) as task_count FROM projects WHERE id = ?',
      [projectId, projectId]
    );

    return NextResponse.json({
      project: {
        ...project,
        tasksCreated: tasks.length,
        phasesCreated: customizations.includePhases ? [...new Set(tasks.map(t => t.phase))].length : 0,
        dependenciesCreated: customizations.includeDependencies ? 'Yes' : 'No'
      }
    });

  } catch (error) {
    console.error('Template project creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}