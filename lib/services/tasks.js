import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Task service layer
 * Business logic for hierarchical task operations
 */
export const taskService = {
  /**
   * Get tasks for a project with optional filtering
   */
  async getTasks(userId, projectId, options = {}) {
    const { teamId, orgId, parentId, status } = options;
    
    let whereConditions = [];
    const params = {};
    
    // Filter by project (if provided)
    if (projectId) {
      whereConditions.push('project_id = @projectId');
      params.projectId = projectId;
    }
    
    // Filter by parent (null for root tasks)
    if (parentId !== undefined) {
      if (parentId === null) {
        whereConditions.push('parent_id IS NULL');
      } else {
        whereConditions.push('parent_id = @parentId');
        params.parentId = parentId;
      }
    }
    
    // Filter by status
    if (status) {
      whereConditions.push('status = @status');
      params.status = status;
    }
    
    const sql = `
      SELECT * FROM tasks 
      ${whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : ''}
      ORDER BY position ASC, created_at ASC
    `;
    
    // Route to appropriate database
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.select('tasks', sql, params);
  },

  /**
   * Get task hierarchy (task with all descendants)
   */
  async getTaskHierarchy(userId, taskId, options = {}) {
    const task = await this.getTask(userId, taskId, options);
    if (!task) return null;
    
    // Get all descendants recursively
    const descendants = await this.getTaskDescendants(userId, taskId, options);
    
    // Build hierarchy tree
    const taskMap = new Map();
    taskMap.set(task.id, { ...task, children: [] });
    
    // Add all descendants to map
    descendants.forEach(desc => {
      taskMap.set(desc.id, { ...desc, children: [] });
    });
    
    // Build parent-child relationships
    descendants.forEach(desc => {
      const parent = taskMap.get(desc.parent_id);
      if (parent) {
        parent.children.push(taskMap.get(desc.id));
      }
    });
    
    return taskMap.get(task.id);
  },

  /**
   * Get single task by ID
   */
  async getTask(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.selectOne('tasks', 'SELECT * FROM tasks WHERE id = @taskId', { taskId });
  },

  /**
   * Get all descendants of a task
   */
  async getTaskDescendants(userId, parentId, options = {}) {
    const { teamId, orgId } = options;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    // Recursive CTE to get all descendants
    const sql = `
      WITH RECURSIVE task_descendants AS (
        SELECT * FROM tasks WHERE parent_id = @parentId
        UNION ALL
        SELECT t.* FROM tasks t
        INNER JOIN task_descendants td ON t.parent_id = td.id
      )
      SELECT * FROM task_descendants
      ORDER BY parent_id, position, created_at
    `;
    
    return db.select('tasks', sql, { parentId });
  },

  /**
   * Create new task
   */
  async createTask(userId, taskData, options = {}) {
    const { teamId, orgId } = options;
    let {
      project_id,
      parent_id = null,
      title,
      description = '',
      status = 'not_started',
      priority = 'medium',
      due_date = null,
      assigned_user_id = null,
      checklist = '[]',
      tags = '[]',
      position = 0
    } = taskData;
    
    // Validate required fields
    if (!title?.trim()) {
      throw new Error('Title is required');
    }
    
    // project_id is optional - tasks can exist at root level without a project
    
    const taskId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const insertData = {
      id: taskId,
      project_id,
      parent_id,
      title: title.trim(),
      description,
      status,
      priority,
      due_date,
      checklist: typeof checklist === 'string' ? checklist : JSON.stringify(checklist),
      tags: typeof tags === 'string' ? tags : JSON.stringify(tags),
      position,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // Only add assigned_user_id for team/org tasks
    if (teamId || orgId) {
      insertData.assigned_user_id = assigned_user_id;
    }
    
    await db.insert('tasks', insertData);
    
    // Return created task
    return this.getTask(userId, taskId, options);
  },

  /**
   * Update task
   */
  async updateTask(userId, taskId, updates, options = {}) {
    const { teamId, orgId } = options;
    
    const allowedFields = [
      'title', 'description', 'status', 'priority', 'due_date',
      'assigned_user_id', 'checklist', 'tags', 'position', 'parent_id'
    ];
    
    const updateData = {};
    
    // Build update data
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        // Handle JSON fields
        if (field === 'checklist' || field === 'tags') {
          updateData[field] = typeof updates[field] === 'string' 
            ? updates[field] 
            : JSON.stringify(updates[field]);
        } else {
          updateData[field] = updates[field];
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateData.updated_at = new Date().toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const result = await db.update('tasks', updateData, { id: taskId });
    
    if (result.changes === 0) {
      throw new Error('Task not found or no changes made');
    }
    
    // Return updated task
    return this.getTask(userId, taskId, options);
  },

  /**
   * Delete task and all descendants
   */
  async deleteTask(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      // Get all descendants first
      const descendants = await this.getTaskDescendants(userId, taskId, options);
      const allTaskIds = [taskId, ...descendants.map(d => d.id)];
      
      // Delete all tasks (parent and descendants)
      let deletedCount = 0;
      for (const id of allTaskIds) {
        const result = await db.delete('tasks', { id });
        deletedCount += result.changes;
      }
      
      return {
        deletedCount,
        deletedTaskIds: allTaskIds
      };
    });
  },

  /**
   * Move task to new parent/position
   */
  async moveTask(userId, taskId, newParentId, newPosition, options = {}) {
    return this.updateTask(userId, taskId, {
      parent_id: newParentId,
      position: newPosition
    }, options);
  },

  /**
   * Update task position with reordering logic
   */
  async updateTaskPosition(userId, taskId, positionData, options = {}) {
    const { teamId, orgId } = options;
    const { position, newParentId } = positionData;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      const task = await this.getTask(userId, taskId, options);
      if (!task) {
        throw new Error('Task not found');
      }

      const currentParentId = task.parent_id;
      const targetParentId = newParentId !== undefined ? newParentId : currentParentId;

      // Prevent circular dependencies
      if (targetParentId && targetParentId !== currentParentId) {
        const descendants = await this.getTaskDescendants(userId, taskId, options);
        const descendantIds = descendants.map(d => d.id);
        
        if (descendantIds.includes(targetParentId)) {
          throw new Error('Cannot move task - would create circular dependency');
        }
      }

      // Get siblings in target parent
      const siblings = await this.getTasks(userId, task.project_id, {
        ...options,
        parentId: targetParentId
      });

      // Filter out the task being moved
      const otherSiblings = siblings.filter(s => s.id !== taskId);

      // Insert at new position
      const updatedSiblings = [];
      const newSiblings = [...otherSiblings];
      newSiblings.splice(position, 0, { ...task, parent_id: targetParentId });

      // Update positions for all affected siblings
      for (let i = 0; i < newSiblings.length; i++) {
        const sibling = newSiblings[i];
        if (sibling.position !== i) {
          await db.update('tasks', 
            { position: i, updated_at: new Date().toISOString() },
            { id: sibling.id }
          );
          updatedSiblings.push({ ...sibling, position: i });
        }
      }

      // Update the moved task's parent if changed
      if (targetParentId !== currentParentId) {
        await db.update('tasks',
          { 
            parent_id: targetParentId,
            position,
            updated_at: new Date().toISOString()
          },
          { id: taskId }
        );
      }

      const updatedTask = await this.getTask(userId, taskId, options);

      return {
        task: updatedTask,
        updatedSiblings
      };
    });
  },

  /**
   * Get task statistics for a project
   */
  async getTaskStats(userId, projectId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
        COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked,
        COUNT(CASE WHEN due_date IS NOT NULL AND due_date < CURRENT_DATE AND status != 'completed' THEN 1 END) as overdue
      FROM tasks
      WHERE project_id = ?
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.selectOne('tasks', sql, [projectId]);
  },

  /**
   * Bulk create tasks with transaction support
   */
  async createBulkTasks(userId, tasksData, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      const createdTasks = [];
      
      for (const taskData of tasksData) {
        const task = await this.createTask(userId, taskData, options);
        createdTasks.push(task);
      }
      
      return createdTasks;
    });
  },

  /**
   * Clone task hierarchy
   */
  async cloneTaskHierarchy(userId, taskId, newProjectId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      const hierarchy = await this.getTaskHierarchy(userId, taskId, options);
      if (!hierarchy) throw new Error('Task not found');
      
      const idMap = new Map(); // Map old IDs to new IDs
      
      const cloneTask = async (task, parentId = null) => {
        const newTaskId = uuidv7();
        idMap.set(task.id, newTaskId);
        
        const taskData = {
          project_id: newProjectId,
          parent_id: parentId,
          title: task.title + ' (Copy)',
          description: task.description,
          status: 'not_started',
          priority: task.priority,
          checklist: task.checklist,
          tags: task.tags,
          position: task.position
        };
        
        if (teamId || orgId) {
          taskData.assigned_user_id = task.assigned_user_id;
        }
        
        const clonedTask = await this.createTask(userId, taskData, options);
        
        // Clone children
        for (const child of task.children) {
          await cloneTask(child, newTaskId);
        }
        
        return clonedTask;
      };
      
      return await cloneTask(hierarchy);
    });
  },

  /**
   * Add task dependency
   */
  async addTaskDependency(userId, taskId, dependsOnTaskId, options = {}) {
    const { teamId, orgId } = options;
    
    // Validate both tasks exist
    const task = await this.getTask(userId, taskId, options);
    const dependsOnTask = await this.getTask(userId, dependsOnTaskId, options);
    
    if (!task || !dependsOnTask) {
      throw new Error('Both tasks must exist to create dependency');
    }
    
    // Prevent circular dependencies
    if (await this.wouldCreateCircularDependency(userId, taskId, dependsOnTaskId, options)) {
      throw new Error('Cannot create circular dependency');
    }
    
    const dependencyId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    await db.insert('task_dependencies', {
      id: dependencyId,
      task_id: taskId,
      depends_on_task_id: dependsOnTaskId,
      created_at: new Date().toISOString()
    });
    
    return this.getTaskDependencies(userId, taskId, options);
  },

  /**
   * Get task dependencies
   */
  async getTaskDependencies(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT td.*, t.title as depends_on_title, t.status as depends_on_status
      FROM task_dependencies td
      LEFT JOIN tasks t ON td.depends_on_task_id = t.id
      WHERE td.task_id = @taskId
      ORDER BY td.created_at ASC
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.select('task_dependencies', sql, { taskId });
  },

  /**
   * Remove task dependency
   */
  async removeTaskDependency(userId, taskId, dependsOnTaskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const result = await db.delete('task_dependencies', { 
      task_id: taskId, 
      depends_on_task_id: dependsOnTaskId 
    });
    
    return {
      removed: result.changes > 0
    };
  },

  /**
   * Check if adding dependency would create circular dependency
   */
  async wouldCreateCircularDependency(userId, taskId, dependsOnTaskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    // Recursive CTE to find all dependencies of dependsOnTaskId
    const sql = `
      WITH RECURSIVE dependency_chain AS (
        SELECT depends_on_task_id FROM task_dependencies WHERE task_id = @dependsOnTaskId
        UNION ALL
        SELECT td.depends_on_task_id 
        FROM task_dependencies td
        INNER JOIN dependency_chain dc ON td.task_id = dc.depends_on_task_id
      )
      SELECT COUNT(*) as count FROM dependency_chain WHERE depends_on_task_id = @taskId
    `;
    
    const result = await db.selectOne('task_dependencies', sql, { taskId, dependsOnTaskId });
    return result.count > 0;
  },

  /**
   * Get tasks that can be started (no unfinished dependencies)
   */
  async getAvailableTasks(userId, projectId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT t.*
      FROM tasks t
      WHERE t.project_id = @projectId
        AND t.status NOT IN ('completed', 'cancelled')
        AND NOT EXISTS (
          SELECT 1 FROM task_dependencies td
          JOIN tasks dt ON td.depends_on_task_id = dt.id
          WHERE td.task_id = t.id 
            AND dt.status NOT IN ('completed', 'cancelled')
        )
      ORDER BY t.priority DESC, t.created_at ASC
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.select('tasks', sql, { projectId });
  },

  /**
   * Calculate task depth in hierarchy (0 = root level)
   */
  async calculateTaskDepth(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      WITH RECURSIVE task_ancestors AS (
        SELECT id, parent_id, 0 as depth
        FROM tasks 
        WHERE id = @taskId
        
        UNION ALL
        
        SELECT t.id, t.parent_id, ta.depth + 1
        FROM tasks t
        INNER JOIN task_ancestors ta ON t.id = ta.parent_id
        WHERE t.parent_id IS NOT NULL
      )
      SELECT MAX(depth) as depth FROM task_ancestors
    `;
    
    const result = await db.selectOne('tasks', sql, { taskId });
    return result?.depth || 0;
  },

  /**
   * Get task with calculated depth
   */
  async getTaskWithDepth(userId, taskId, options = {}) {
    const task = await this.getTask(userId, taskId, options);
    if (!task) return null;
    
    const depth = await this.calculateTaskDepth(userId, taskId, options);
    return { ...task, depth };
  },

  /**
   * Get task ancestors (path from task to root)
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID to get ancestors for
   * @param {Object} options - Options object
   * @param {string} [options.teamId] - Team ID for team database
   * @param {string} [options.orgId] - Organization ID for org database
   * @returns {Promise<Array>} Array of ancestor tasks ordered from nearest parent to root
   */
  async getTaskAncestors(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      WITH RECURSIVE task_ancestors AS (
        SELECT id, parent_id, title, 0 as level
        FROM tasks 
        WHERE id = @taskId
        
        UNION ALL
        
        SELECT t.id, t.parent_id, t.title, ta.level + 1
        FROM tasks t
        INNER JOIN task_ancestors ta ON t.id = ta.parent_id
        WHERE t.parent_id IS NOT NULL
      )
      SELECT * FROM task_ancestors 
      WHERE level > 0
      ORDER BY level DESC
    `;
    
    return db.select('tasks', sql, { taskId });
  },

  /**
   * Get task siblings (same parent)
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID to get siblings for
   * @param {Object} options - Options object
   * @param {string} [options.teamId] - Team ID for team database
   * @param {string} [options.orgId] - Organization ID for org database
   * @param {boolean} [options.includeSelf=false] - Whether to include the task itself in results
   * @returns {Promise<Array>} Array of sibling tasks with same parent
   */
  async getTaskSiblings(userId, taskId, options = {}) {
    const { teamId, orgId, includeSelf = false } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const task = await this.getTask(userId, taskId, options);
    if (!task) return [];
    
    const sql = `
      SELECT * FROM tasks 
      WHERE ${task.parent_id ? 'parent_id = @parentId' : 'parent_id IS NULL'}
        AND project_id = @projectId
        ${!includeSelf ? 'AND id != @taskId' : ''}
      ORDER BY position ASC, created_at ASC
    `;
    
    return db.select('tasks', sql, {
      parentId: task.parent_id,
      projectId: task.project_id,
      taskId
    });
  },

  /**
   * Get direct children of task
   * @param {string} userId - User ID
   * @param {string} taskId - Parent task ID
   * @param {Object} options - Options object
   * @param {string} [options.teamId] - Team ID for team database
   * @param {string} [options.orgId] - Organization ID for org database
   * @returns {Promise<Array>} Array of direct child tasks
   */
  async getTaskChildren(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      SELECT * FROM tasks 
      WHERE parent_id = @taskId
      ORDER BY position ASC, created_at ASC
    `;
    
    return db.select('tasks', sql, { taskId });
  },

  /**
   * Get task path from root to task (breadcrumb trail)
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID to get path for
   * @param {Object} options - Options object
   * @param {string} [options.teamId] - Team ID for team database
   * @param {string} [options.orgId] - Organization ID for org database
   * @returns {Promise<Array>} Array of tasks from root to target task (breadcrumb trail)
   */
  async getTaskPath(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      WITH RECURSIVE task_path AS (
        SELECT id, parent_id, title, 0 as level
        FROM tasks 
        WHERE id = @taskId
        
        UNION ALL
        
        SELECT t.id, t.parent_id, t.title, tp.level + 1
        FROM tasks t
        INNER JOIN task_path tp ON t.id = tp.parent_id
        WHERE t.parent_id IS NOT NULL
      )
      SELECT * FROM task_path 
      ORDER BY level DESC
    `;
    
    return db.select('tasks', sql, { taskId });
  },

  /**
   * Get task tree statistics (useful for performance estimates)
   * @param {string} userId - User ID
   * @param {string} taskId - Root task ID for tree statistics
   * @param {Object} options - Options object
   * @param {string} [options.teamId] - Team ID for team database
   * @param {string} [options.orgId] - Organization ID for org database
   * @returns {Promise<Object>} Tree statistics including counts, completion rate, and estimates
   */
  async getTaskTreeStats(userId, taskId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const sql = `
      WITH RECURSIVE task_tree AS (
        SELECT id, parent_id, status, estimated_hours, 0 as level
        FROM tasks 
        WHERE id = @taskId
        
        UNION ALL
        
        SELECT t.id, t.parent_id, t.status, t.estimated_hours, tt.level + 1
        FROM tasks t
        INNER JOIN task_tree tt ON t.parent_id = tt.id
      )
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as active_tasks,
        COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked_tasks,
        SUM(estimated_hours) as total_estimated_hours,
        MAX(level) as max_depth,
        COUNT(CASE WHEN level = 0 THEN 1 END) as is_root
      FROM task_tree
    `;
    
    const stats = await db.selectOne('tasks', sql, { taskId });
    
    return {
      ...stats,
      completion_percentage: stats.total_tasks > 0 
        ? Math.round((stats.completed_tasks / stats.total_tasks) * 100) 
        : 0
    };
  }
};