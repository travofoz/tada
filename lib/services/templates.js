import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Configuration Templates Service Layer
 * 
 * OVERVIEW:
 * =========
 * Manages the flexible template system where workflow configurations are stored as JSON objects
 * in the database. Supports dynamic template creation, sharing, AI-assisted optimization, and 
 * safe configuration updates without data loss.
 * 
 * KEY CONCEPTS:
 * =============
 * 
 * Template Types:
 * - board_config: Board/Kanban workflow configurations (statuses, WIP limits, rules)
 * - waterfall_config: Waterfall methodology settings (phases, dependencies, timeline)
 * - notification_config: Notification rules and preferences
 * - time_tracking_config: Time tracking and billing settings
 * 
 * Template Categories:
 * - system: Built-in templates (TADA Hybrid, Strict Kanban, Strict Scrum)
 * - user: User-created templates
 * - ai_generated: AI-optimized templates based on usage patterns
 * - shared: Community/team shared templates
 * 
 * SAFETY SYSTEM:
 * ==============
 * 
 * Safe Changes (can be applied without confirmation):
 * - UI display options (show_cycle_time, show_assignee, etc.)
 * - Notification preferences (auto_alerts)
 * - Cosmetic workflow settings
 * 
 * Breaking Changes (require explicit confirmation or new project):
 * - task_statuses: Changes affect existing task data
 * - default_status: Could invalidate existing tasks
 * - workflow_type: Fundamentally changes board behavior
 * - sprint_length: Affects sprint calculations
 * - time_boxing: Changes core workflow rules
 * 
 * APPLICATION MODES:
 * ==================
 * 
 * 1. Safe-Only Mode (safeOnly: true):
 *    - Only applies cosmetic/display changes
 *    - Never touches existing task data
 *    - Perfect for ongoing projects
 * 
 * 2. Full Mode with Confirmation (forceApply: true, statusMapping: {...}):
 *    - Applies all changes including breaking ones
 *    - Remaps existing task statuses using provided mapping
 *    - Includes transaction rollback on failure
 * 
 * 3. Preview Mode:
 *    - Analyzes what would change without applying
 *    - Suggests status mappings for affected tasks
 *    - Categorizes safe vs breaking changes
 * 
 * AUDIT TRAIL:
 * ============
 * All template applications are automatically logged in the audit system, allowing users to:
 * - Instantly revert to previous configurations
 * - Track who applied what template when
 * - Experiment with configurations knowing they can undo
 * 
 * USAGE PATTERNS:
 * ===============
 * 
 * New Project Setup:
 * ```javascript
 * // User creates project, browses available templates
 * const templates = await templateService.getTemplatesByType('board_config', { category: 'system' });
 * // Applies chosen template (no existing data to worry about)
 * await templateService.applyTemplateToProject(templateId, projectId, userId);
 * ```
 * 
 * Existing Project Safe Updates:
 * ```javascript
 * // Preview changes first
 * const impact = await templateService.previewTemplateImpact(templateId, projectId, userId);
 * // Apply only safe changes
 * await templateService.applyTemplateToProject(templateId, projectId, userId, { safeOnly: true });
 * ```
 * 
 * Configuration Reset (with data migration):
 * ```javascript
 * // Preview impact and get suggested mappings
 * const impact = await templateService.previewTemplateImpact(templateId, projectId, userId);
 * // User confirms mappings in UI
 * const statusMapping = { 'old_status': 'new_status' };
 * // Apply with explicit mapping
 * await templateService.applyTemplateToProject(templateId, projectId, userId, { 
 *   statusMapping, 
 *   forceApply: true 
 * });
 * ```
 * 
 * AI Template Generation:
 * ```javascript
 * // AI analyzes workflow efficiency and suggests optimizations
 * const optimizedConfig = analyzeWorkflowPatterns(currentProjectSettings);
 * const template = await templateService.createTemplate({
 *   name: 'AI Optimized - Team Velocity',
 *   type: 'board_config',
 *   config_json: optimizedConfig,
 *   category: 'ai_generated'
 * }, userId);
 * ```
 */
export const templateService = {
  /**
   * Get templates by type
   */
  async getTemplatesByType(templateType, options = {}) {
    const { category, includeUsage = false, limit } = options;
    
    let whereConditions = ['type = @templateType'];
    const params = { templateType };
    
    if (category) {
      whereConditions.push('category = @category');
      params.category = category;
    }
    
    let sql = `
      SELECT id, name, type, config_json, description, category, 
             is_system_default, created_at
      ${includeUsage ? ', usage_count' : ''}
      FROM config_templates 
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY is_system_default DESC, usage_count DESC, name ASC
    `;
    
    if (limit) {
      sql += ' LIMIT @limit';
      params.limit = limit;
    }
    
    return tadaDb.system.select('config_templates', sql, params);
  },

  /**
   * Get template by ID
   */
  async getTemplate(templateId) {
    const sql = `
      SELECT id, name, type, config_json, description, category,
             created_by_user_id, is_system_default, usage_count,
             created_at, updated_at
      FROM config_templates 
      WHERE id = @templateId
    `;
    
    return tadaDb.system.selectOne('config_templates', sql, { templateId });
  },

  /**
   * Get template by name (system templates)
   */
  async getSystemTemplate(templateName) {
    const sql = `
      SELECT id, name, type, config_json, description
      FROM config_templates 
      WHERE (name LIKE @templateName OR id = @templateName)
        AND is_system_default = true
    `;
    
    return tadaDb.system.selectOne('config_templates', sql, { templateName: `%${templateName}%` });
  },

  /**
   * Create new template
   */
  async createTemplate(templateData, createdByUserId = null) {
    const {
      name,
      type,
      config_json,
      description = '',
      category = 'user'
    } = templateData;
    
    if (!name?.trim() || !type?.trim() || !config_json) {
      throw new Error('Template name, type, and config_json are required');
    }
    
    // Validate config_json is valid JSON
    try {
      JSON.parse(typeof config_json === 'string' ? config_json : JSON.stringify(config_json));
    } catch (error) {
      throw new Error('Invalid JSON configuration');
    }
    
    return tadaDb.system.transaction(async () => {
      const templateId = uuidv7();
      
      await tadaDb.system.insert('config_templates', {
        id: templateId,
        name: name.trim(),
        type: type.trim(),
        config_json: typeof config_json === 'string' ? config_json : JSON.stringify(config_json),
        description: description?.trim() || '',
        category,
        created_by_user_id: createdByUserId,
        is_system_default: false,
        usage_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      return this.getTemplate(templateId);
    });
  },

  /**
   * Update template
   */
  async updateTemplate(templateId, updates, updatedByUserId) {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    // Only template creator or admins can update user templates
    // System templates can only be updated by admins (separate process)
    if (template.is_system_default) {
      throw new Error('System templates cannot be updated through this method');
    }
    
    if (template.created_by_user_id && template.created_by_user_id !== updatedByUserId) {
      throw new Error('Only template creator can update this template');
    }
    
    const allowedFields = ['name', 'config_json', 'description', 'category'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'config_json') {
          // Validate JSON
          try {
            JSON.parse(typeof updates[field] === 'string' ? updates[field] : JSON.stringify(updates[field]));
            updateData[field] = typeof updates[field] === 'string' ? updates[field] : JSON.stringify(updates[field]);
          } catch (error) {
            throw new Error('Invalid JSON configuration');
          }
        } else if (field === 'name' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else {
          updateData[field] = updates[field];
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateData.updated_at = new Date().toISOString();
    
    const result = await tadaDb.system.update('config_templates', updateData, { id: templateId });
    
    if (result.changes === 0) {
      throw new Error('Template not found or no changes made');
    }
    
    return this.getTemplate(templateId);
  },

  /**
   * Delete template
   */
  async deleteTemplate(templateId, deletedByUserId) {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    // System templates cannot be deleted
    if (template.is_system_default) {
      throw new Error('System templates cannot be deleted');
    }
    
    // Only template creator can delete
    if (template.created_by_user_id && template.created_by_user_id !== deletedByUserId) {
      throw new Error('Only template creator can delete this template');
    }
    
    const result = await tadaDb.system.delete('config_templates', { id: templateId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Increment usage count for template
   */
  async incrementUsage(templateId) {
    const sql = `
      UPDATE config_templates 
      SET usage_count = usage_count + 1, updated_at = @updated_at 
      WHERE id = @templateId
    `;
    
    await tadaDb.system.execute('config_templates', sql, {
      templateId,
      updated_at: new Date().toISOString()
    });
  },

  /**
   * Clone template (create copy)
   */
  async cloneTemplate(templateId, newName, clonedByUserId) {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    const cloneData = {
      name: newName || `${template.name} (Copy)`,
      type: template.type,
      config_json: template.config_json,
      description: template.description ? `${template.description} (Cloned from ${template.name})` : `Cloned from ${template.name}`,
      category: 'user'
    };
    
    return this.createTemplate(cloneData, clonedByUserId);
  },

  /**
   * Identify safe vs breaking changes in template configuration
   */
  _categorizeConfigChanges(currentConfig, newConfig) {
    const safeChanges = {};
    const breakingChanges = {};
    const lockedFields = new Set([
      'task_statuses',          // Changes affect existing task data
      'default_status',         // Could invalidate existing tasks
      'workflow_type',          // Fundamentally changes board behavior
      'sprint_length',          // Affects sprint calculations
      'time_boxing'             // Changes workflow rules
    ]);
    
    const cosmenticFields = new Set([
      'show_cycle_time',        // UI display only
      'show_assignee',          // UI display only
      'show_due_dates',         // UI display only
      'show_estimates',         // UI display only
      'show_burndown',          // UI display only
      'auto_alerts'             // Notification preferences
    ]);
    
    Object.keys(newConfig).forEach(key => {
      if (lockedFields.has(key)) {
        if (JSON.stringify(currentConfig[key]) !== JSON.stringify(newConfig[key])) {
          breakingChanges[key] = {
            current: currentConfig[key],
            new: newConfig[key],
            reason: 'Affects existing project data or core workflow'
          };
        }
      } else if (cosmenticFields.has(key) || !currentConfig.hasOwnProperty(key)) {
        safeChanges[key] = {
          current: currentConfig[key],
          new: newConfig[key]
        };
      } else {
        // Configurable changes that might be safe
        if (JSON.stringify(currentConfig[key]) !== JSON.stringify(newConfig[key])) {
          safeChanges[key] = {
            current: currentConfig[key],
            new: newConfig[key]
          };
        }
      }
    });
    
    return { safeChanges, breakingChanges };
  },

  /**
   * Preview template application impacts before applying
   */
  async previewTemplateImpact(templateId, projectId, userId, options = {}) {
    const { teamId, orgId } = options;
    
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    const templateConfig = JSON.parse(template.config_json);
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    // Get current project settings and tasks
    const project = await db.selectOne('projects', 'SELECT settings FROM projects WHERE id = ?', [projectId]);
    if (!project) {
      throw new Error('Project not found');
    }
    
    const currentSettings = project.settings ? JSON.parse(project.settings) : {};
    
    // Categorize changes as safe or breaking
    const { safeChanges, breakingChanges } = this._categorizeConfigChanges(currentSettings, templateConfig);
    
    // For breaking changes, analyze task impact
    let taskImpact = {};
    if (Object.keys(breakingChanges).length > 0) {
      const tasks = await db.select('tasks', 'SELECT id, title, status FROM tasks WHERE project_id = ?', [projectId]);
      
      if (breakingChanges.task_statuses) {
        const currentStatuses = breakingChanges.task_statuses.current || [];
        const newStatuses = breakingChanges.task_statuses.new || [];
        
        const statusMapping = {};
        const unmappableStatuses = [];
        const affectedTasks = [];
        
        // Find affected tasks
        tasks.forEach(task => {
          if (!newStatuses.includes(task.status)) {
            affectedTasks.push(task);
            
            const mapping = this._suggestStatusMapping(task.status, currentStatuses, newStatuses);
            if (mapping) {
              statusMapping[task.status] = mapping;
            } else {
              if (!unmappableStatuses.includes(task.status)) {
                unmappableStatuses.push(task.status);
              }
            }
          }
        });
        
        taskImpact = {
          affected_tasks: affectedTasks.length,
          tasks_requiring_remapping: affectedTasks,
          suggested_status_mapping: statusMapping,
          unmappable_statuses: unmappableStatuses
        };
      }
    }
    
    return {
      template: template.name,
      config_analysis: {
        safe_changes: safeChanges,
        breaking_changes: breakingChanges,
        can_apply_safely: Object.keys(breakingChanges).length === 0
      },
      task_impact: taskImpact,
      requires_confirmation: Object.keys(breakingChanges).length > 0,
      recommendation: Object.keys(breakingChanges).length === 0 
        ? 'Safe to apply - no breaking changes detected'
        : 'Breaking changes detected - requires explicit confirmation or create new project from template'
    };
  },

  /**
   * Suggest status mapping between old and new configurations
   */
  _suggestStatusMapping(oldStatus, oldStatuses, newStatuses) {
    // Direct match
    if (newStatuses.includes(oldStatus)) {
      return oldStatus;
    }
    
    // Common status mappings
    const mappingRules = {
      'backlog': ['backlog', 'product_backlog', 'to_do'],
      'to_do': ['to_do', 'ready', 'backlog'],
      'ready': ['ready', 'to_do', 'sprint_backlog'],
      'in_progress': ['in_progress', 'doing', 'active'],
      'review': ['review', 'testing', 'qa', 'done'],
      'done': ['done', 'completed', 'finished'],
      'completed': ['completed', 'done', 'finished'],
      'not_started': ['not_started', 'backlog', 'to_do'],
      'cancelled': ['cancelled', 'blocked', 'done'],
      'blocked': ['blocked', 'cancelled', 'review'],
      'product_backlog': ['product_backlog', 'backlog', 'to_do'],
      'sprint_backlog': ['sprint_backlog', 'ready', 'to_do']
    };
    
    const candidates = mappingRules[oldStatus] || [];
    for (const candidate of candidates) {
      if (newStatuses.includes(candidate)) {
        return candidate;
      }
    }
    
    return null;
  },

  /**
   * Apply template to project with status mapping
   */
  async applyTemplateToProject(templateId, projectId, userId, options = {}) {
    const { teamId, orgId, statusMapping = {}, forceApply = false, safeOnly = false } = options;
    
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    const templateConfig = JSON.parse(template.config_json);
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return tadaDb.system.transaction(async () => {
      // Always check impact first
      const impact = await this.previewTemplateImpact(templateId, projectId, userId, { teamId, orgId });
      
      if (safeOnly && !impact.config_analysis.can_apply_safely) {
        throw new Error('BREAKING_CHANGES_DETECTED', { 
          message: 'Cannot apply template in safe-only mode - breaking changes detected',
          impact 
        });
      }
      
      if (!forceApply && !safeOnly && impact.requires_confirmation && Object.keys(statusMapping).length === 0) {
        throw new Error('CONFIRMATION_REQUIRED', { 
          message: 'Breaking changes require explicit confirmation or status mapping',
          impact 
        });
      }
      
      // Get current project and tasks
      const project = await db.selectOne('projects', 'SELECT settings FROM projects WHERE id = ?', [projectId]);
      if (!project) {
        throw new Error('Project not found');
      }
      
      const currentSettings = project.settings ? JSON.parse(project.settings) : {};
      
      // Determine what to apply based on mode
      let configToApply;
      if (safeOnly) {
        // Only apply safe changes
        configToApply = { ...currentSettings };
        Object.keys(impact.config_analysis.safe_changes).forEach(key => {
          configToApply[key] = templateConfig[key];
        });
      } else {
        // Apply all changes (with task mapping if needed)
        if (Object.keys(statusMapping).length > 0) {
          const updateTaskStatus = db.prepare(`
            UPDATE tasks SET status = @newStatus, updated_at = @updated_at
            WHERE project_id = @projectId AND status = @oldStatus
          `);
          
          for (const [oldStatus, newStatus] of Object.entries(statusMapping)) {
            await updateTaskStatus.run({
              newStatus,
              oldStatus,
              projectId,
              updated_at: new Date().toISOString()
            });
          }
        }
        configToApply = { ...currentSettings, ...templateConfig };
      }
      
      // Update project settings
      await db.update('projects', 
        { 
          settings: JSON.stringify(configToApply),
          updated_at: new Date().toISOString()
        },
        { id: projectId }
      );
      
      // Increment usage count
      await this.incrementUsage(templateId);
      
      return {
        applied: true,
        template: template.name,
        mode: safeOnly ? 'safe_only' : 'full',
        settings: configToApply,
        changes_applied: safeOnly 
          ? Object.keys(impact.config_analysis.safe_changes)
          : Object.keys(templateConfig),
        tasks_updated: Object.keys(statusMapping).length > 0,
        status_mappings: statusMapping,
        breaking_changes_ignored: safeOnly ? Object.keys(impact.config_analysis.breaking_changes) : []
      };
    });
  },

  /**
   * Get popular templates by type
   */
  async getPopularTemplates(templateType, limit = 10) {
    const sql = `
      SELECT id, name, type, config_json, description, usage_count
      FROM config_templates 
      WHERE type = @templateType AND usage_count > 0
      ORDER BY usage_count DESC, name ASC
      LIMIT @limit
    `;
    
    return tadaDb.system.select('config_templates', sql, { templateType, limit });
  }
};