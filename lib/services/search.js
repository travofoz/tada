import { tadaDb } from '../database/tada-db.js';

/**
 * Search Service
 * Provides search functionality across tasks, projects, and content
 * @module SearchService
 */
export const searchService = {
  /**
   * Search across all content
   * @param {string} userId - User ID
   * @param {string} query - Search query
   * @param {Object} [options] - Search options
   * @param {Array<string>} [options.types=['tasks', 'projects']] - Content types to search
   * @param {number} [options.limit=50] - Max results per type
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Object>} Search results grouped by type
   */
  async search(userId, query, options = {}) {
    const { types = ['tasks', 'projects'], limit = 50, teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const results = {};
    const searchTerm = `%${query.toLowerCase()}%`;

    if (types.includes('tasks') || types.includes('projects')) {
      const tasks = db.select('tasks', {
        limit: limit * 2 // Get more to filter by type
      }).filter(task => {
        const matchesQuery = 
          task.title?.toLowerCase().includes(query.toLowerCase()) ||
          task.description?.toLowerCase().includes(query.toLowerCase());
        return matchesQuery;
      });

      if (types.includes('tasks')) {
        results.tasks = tasks.filter(t => !t.is_project).slice(0, limit);
      }
      
      if (types.includes('projects')) {
        results.projects = tasks.filter(t => t.is_project).slice(0, limit);
      }
    }

    if (types.includes('comments')) {
      results.comments = db.select('comments', {
        limit
      }).filter(comment => 
        comment.content?.toLowerCase().includes(query.toLowerCase())
      );
    }

    if (types.includes('notes')) {
      results.notes = db.select('notes', {
        limit
      }).filter(note => 
        note.content?.toLowerCase().includes(query.toLowerCase())
      );
    }

    return {
      query,
      results,
      total: Object.values(results).reduce((sum, arr) => sum + arr.length, 0)
    };
  }
};