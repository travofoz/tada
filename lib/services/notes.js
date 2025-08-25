import { tadaDb } from '../database/tada-db.js';

/**
 * Notes Service
 * Handles progress notes, updates, and activity logs
 * @module NotesService
 */
export const notesService = {
  /**
   * Get notes for a task
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} [options] - Query options
   * @param {string} [options.note_type] - Filter by note type
   * @param {number} [options.limit=100] - Max results to return
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of notes
   */
  async getTaskNotes(userId, taskId, options = {}) {
    const { note_type, limit = 100, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const where = { task_id: taskId };
    if (note_type) where.note_type = note_type;

    return db.select('notes', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Create new note
   * @param {string} userId - User ID
   * @param {string} taskId - Task ID
   * @param {Object} noteData - Note data
   * @param {string} noteData.content - Note content
   * @param {string} [noteData.note_type='update'] - Note type (update, status_change, time_log, ai_insight)
   * @param {Object} [noteData.metadata] - Additional metadata
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created note
   */
  async createNote(userId, taskId, noteData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const note = {
      id: uuidv7(),
      task_id: taskId,
      content: noteData.content,
      note_type: noteData.note_type || 'update',
      metadata: JSON.stringify(noteData.metadata || {}),
      created_at: new Date().toISOString()
    };

    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.insert('notes', note);
    return note;
  },

  /**
   * Delete note
   * @param {string} userId - User ID
   * @param {string} noteId - Note ID
   * @param {Object} [context] - Database context
   * @returns {Promise<boolean>} Success status
   */
  async deleteNote(userId, noteId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.delete('notes', { id: noteId });
    return result.changes > 0;
  }
};