import { tadaDb } from '../database/tada-db.js';

/**
 * Templates Service  
 * Handles project and task templates
 * @module TemplatesService
 */
export const templatesService = {
  /**
   * Get available templates
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @returns {Promise<Array>} Array of templates
   */
  async getTemplates(userId, options = {}) {
    // For now, return hardcoded templates
    // In the future, this would come from a templates database/API
    return [
      {
        id: 'web-app-starter',
        name: 'Web Application Starter',
        description: 'Complete web application development template',
        category: 'development',
        tasks: [
          { title: 'Setup Development Environment', estimated_hours: 2 },
          { title: 'Design Database Schema', estimated_hours: 4 },
          { title: 'Build Authentication System', estimated_hours: 8 },
          { title: 'Create API Endpoints', estimated_hours: 12 },
          { title: 'Implement Frontend UI', estimated_hours: 16 },
          { title: 'Add Testing Suite', estimated_hours: 6 },
          { title: 'Deploy to Production', estimated_hours: 4 }
        ]
      },
      {
        id: 'marketing-campaign',
        name: 'Marketing Campaign',
        description: 'Complete marketing campaign management',
        category: 'marketing',
        tasks: [
          { title: 'Market Research', estimated_hours: 8 },
          { title: 'Define Target Audience', estimated_hours: 4 },
          { title: 'Create Content Strategy', estimated_hours: 6 },
          { title: 'Design Creative Assets', estimated_hours: 12 },
          { title: 'Launch Campaign', estimated_hours: 2 },
          { title: 'Monitor and Optimize', estimated_hours: 8 }
        ]
      }
    ];
  },

  /**
   * Apply template to create project
   * @param {string} userId - User ID
   * @param {string} templateId - Template ID
   * @param {Object} projectData - Project customization data
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created project with tasks
   */
  async applyTemplate(userId, templateId, projectData, context = {}) {
    const templates = await this.getTemplates(userId);
    const template = templates.find(t => t.id === templateId);
    
    if (!template) {
      throw new Error('Template not found');
    }

    const { projectService } = require('./projects.js');
    const { taskService } = require('./tasks.js');
    
    // Create project
    const project = await projectService.createProject(userId, {
      title: projectData.title || template.name,
      description: projectData.description || template.description,
      ...projectData
    }, context);

    // Create tasks from template
    const tasks = [];
    for (const taskData of template.tasks) {
      const task = await taskService.createTask(userId, {
        ...taskData,
        parent_id: project.id,
        status: 'pending'
      }, context);
      tasks.push(task);
    }

    return { project, tasks };
  }
};