import { tadaDb } from '../database/tada-db.js';

/**
 * Categories Service
 * Handles global tags and categories for organization
 * @module CategoriesService
 */
export const categoriesService = {
  /**
   * Get all categories
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {string} [options.teamId] - Team context
   * @param {string} [options.orgId] - Organization context
   * @returns {Promise<Array>} Array of categories
   */
  async getCategories(userId, options = {}) {
    const { teamId, orgId } = options;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    return db.select('categories', {
      orderBy: { name: 'asc' }
    });
  },

  /**
   * Create new category
   * @param {string} userId - User ID
   * @param {Object} categoryData - Category data
   * @param {string} categoryData.name - Category name
   * @param {string} [categoryData.color='#6b7280'] - Category color
   * @param {string} [categoryData.description] - Category description
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Created category
   */
  async createCategory(userId, categoryData, context = {}) {
    const { teamId, orgId } = context;
    const { uuidv7 } = require('uuidv7');
    
    const category = {
      id: uuidv7(),
      name: categoryData.name,
      color: categoryData.color || '#6b7280',
      description: categoryData.description || null,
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

    db.insert('categories', category);
    return category;
  },

  /**
   * Update category
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @param {Object} updates - Fields to update
   * @param {Object} [context] - Database context
   * @returns {Promise<Object>} Updated category
   */
  async updateCategory(userId, categoryId, updates, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    db.update('categories', updates, { id: categoryId });
    return db.selectOne('categories', { where: { id: categoryId } });
  },

  /**
   * Delete category
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @param {Object} [context] - Database context
   * @returns {Promise<boolean>} Success status
   */
  async deleteCategory(userId, categoryId, context = {}) {
    const { teamId, orgId } = context;
    
    let db;
    if (orgId) {
      db = tadaDb.org(orgId);
    } else if (teamId) {
      db = tadaDb.teams;
    } else {
      db = tadaDb.user(userId);
    }

    const result = db.delete('categories', { id: categoryId });
    return result.changes > 0;
  }
};