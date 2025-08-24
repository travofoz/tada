import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Notes service layer
 * Business logic for activity updates and progress notes on projects and tasks
 */
export const noteService = {
  /**
   * Get notes for a resource (project or task)
   */
  async getNotes(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId, noteType, orderBy = 'created_at', direction = 'desc', limit } = options;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    // Build query object
    const queryObj = {
      where: {
        resource_type: resourceType,
        resource_id: resourceId
      },
      orderBy: { [orderBy]: direction }
    };
    
    if (noteType) {
      queryObj.where.note_type = noteType;
    }
    
    if (limit) {
      queryObj.limit = limit;
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    return db.select(tableName, queryObj);
  },

  /**
   * Get notes for project
   */
  async getProjectNotes(userId, projectId, options = {}) {
    return this.getNotes(userId, 'project', projectId, options);
  },

  /**
   * Get notes for task
   */
  async getTaskNotes(userId, taskId, options = {}) {
    return this.getNotes(userId, 'task', taskId, options);
  },

  /**
   * Create new note
   */
  async createNote(userId, resourceType, resourceId, noteData, options = {}) {
    const { teamId, orgId } = options;
    const {
      content,
      note_type = 'update',
      metadata = {}
    } = noteData;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    if (!content?.trim()) {
      throw new Error('Note content is required');
    }
    
    const noteId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    const insertData = {
      id: noteId,
      resource_type: resourceType,
      resource_id: resourceId,
      content: content.trim(),
      note_type,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      created_at: new Date().toISOString()
    };
    
    // Add user_id for org/team notes
    if (orgId || teamId) {
      insertData.user_id = userId;
    }
    
    await db.insert(tableName, insertData);
    
    return this.getNote(userId, noteId, options);
  },

  /**
   * Create project note
   */
  async createProjectNote(userId, projectId, noteData, options = {}) {
    return this.createNote(userId, 'project', projectId, noteData, options);
  },

  /**
   * Create task note
   */
  async createTaskNote(userId, taskId, noteData, options = {}) {
    return this.createNote(userId, 'task', taskId, noteData, options);
  },

  /**
   * Create change log note (for tracking field changes)
   */
  async createChangeNote(userId, resourceType, resourceId, fieldName, oldValue, newValue, options = {}) {
    const metadata = {
      field: fieldName,
      old_value: oldValue,
      new_value: newValue
    };
    
    const content = `${fieldName} changed from "${oldValue}" to "${newValue}"`;
    
    return this.createNote(userId, resourceType, resourceId, {
      content,
      note_type: 'change',
      metadata
    }, options);
  },

  /**
   * Get single note
   */
  async getNote(userId, noteId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    return db.selectOne(tableName, { where: { id: noteId } });
  },

  /**
   * Update note
   */
  async updateNote(userId, noteId, updates, options = {}) {
    const { teamId, orgId } = options;
    
    const note = await this.getNote(userId, noteId, options);
    if (!note) {
      throw new Error('Note not found');
    }
    
    const allowedFields = ['content', 'note_type', 'metadata'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'content' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'metadata') {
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
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    const result = await db.update(tableName, updateData, { id: noteId });
    
    if (result.changes === 0) {
      throw new Error('Note not found or no changes made');
    }
    
    return this.getNote(userId, noteId, options);
  },

  /**
   * Delete note
   */
  async deleteNote(userId, noteId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    // Get note to verify ownership (for user notes)
    const note = await this.getNote(userId, noteId, options);
    if (!note) {
      throw new Error('Note not found');
    }
    
    // For user notes, verify ownership
    if (!orgId && !teamId && note.user_id && note.user_id !== userId) {
      throw new Error('Cannot delete note belonging to another user');
    }
    
    const result = await db.delete(tableName, { id: noteId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Get note statistics for resource
   */
  async getNoteStats(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    const sql = `
      SELECT 
        COUNT(*) as total_notes,
        COUNT(CASE WHEN note_type = 'update' THEN 1 END) as updates,
        COUNT(CASE WHEN note_type = 'change' THEN 1 END) as changes,
        COUNT(DISTINCT note_type) as note_types,
        COUNT(DISTINCT ${orgId || teamId ? 'user_id' : 'id'}) as unique_contributors
      FROM ${tableName}
      WHERE resource_type = @resourceType AND resource_id = @resourceId
    `;
    
    return db.selectOne(tableName, sql, { resourceType, resourceId });
  },

  /**
   * Get activity timeline for resource
   */
  async getActivityTimeline(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId, days = 30 } = options;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    const sql = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as note_count,
        COUNT(CASE WHEN note_type = 'update' THEN 1 END) as updates,
        COUNT(CASE WHEN note_type = 'change' THEN 1 END) as changes
      FROM ${tableName}
      WHERE resource_type = @resourceType 
        AND resource_id = @resourceId 
        AND created_at >= @cutoff
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;
    
    return db.select(tableName, sql, { resourceType, resourceId, cutoff });
  },

  /**
   * Get recent activity across all resources
   */
  async getRecentActivity(userId, options = {}) {
    const { teamId, orgId, limit = 20, noteType } = options;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_notes' : 'notes';
    
    const queryObj = {
      orderBy: { created_at: 'desc' },
      limit
    };
    
    if (noteType) {
      queryObj.where = { note_type: noteType };
    }
    
    return db.select(tableName, queryObj);
  },

  /**
   * Bulk create notes
   */
  async bulkCreateNotes(userId, notesData, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      const createdNotes = [];
      
      for (const noteData of notesData) {
        const { resourceType, resourceId, ...noteContent } = noteData;
        const note = await this.createNote(userId, resourceType, resourceId, noteContent, options);
        createdNotes.push(note);
      }
      
      return createdNotes;
    });
  }
};