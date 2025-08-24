import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Categories service layer
 * Business logic for structured tagging and categorization
 */
export const categoriesService = {
  /**
   * Get user categories
   */
  async getUserCategories(userId, options = {}) {
    const { sortBy = 'name' } = options;
    
    const validSortFields = ['name', 'created_at', 'color'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';
    
    const sql = `SELECT * FROM categories ORDER BY ${sortField} ASC`;
    return tadaDb.user(userId).select('categories', sql);
  },

  /**
   * Get organization categories
   */
  async getOrgCategories(orgId, options = {}) {
    const { sortBy = 'name' } = options;
    
    const validSortFields = ['name', 'created_at', 'color'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';
    
    const sql = `SELECT * FROM org_categories ORDER BY ${sortField} ASC`;
    return tadaDb.org(orgId).select('org_categories', sql);
  },

  /**
   * Create user category
   */
  async createUserCategory(userId, categoryData) {
    const {
      name,
      color = '#6b7280',
      description = ''
    } = categoryData;
    
    if (!name?.trim()) {
      throw new Error('Category name is required');
    }
    
    return tadaDb.user(userId).transaction(async () => {
      // Check for duplicate name
      const existing = await tadaDb.user(userId).selectOne('categories',
        'SELECT * FROM categories WHERE LOWER(name) = LOWER(@name)',
        { name: name.trim() }
      );
      
      if (existing) {
        throw new Error('Category with this name already exists');
      }
      
      const categoryId = uuidv7();
      await tadaDb.user(userId).insert('categories', {
        id: categoryId,
        name: name.trim(),
        color: color.trim(),
        description: description?.trim() || '',
        created_at: new Date().toISOString()
      });
      
      return this.getUserCategory(userId, categoryId);
    });
  },

  /**
   * Create organization category
   */
  async createOrgCategory(orgId, categoryData) {
    const {
      name,
      color = '#6b7280',
      description = ''
    } = categoryData;
    
    if (!name?.trim()) {
      throw new Error('Category name is required');
    }
    
    return tadaDb.org(orgId).transaction(async () => {
      // Check for duplicate name
      const existing = await tadaDb.org(orgId).selectOne('org_categories',
        'SELECT * FROM org_categories WHERE LOWER(name) = LOWER(@name)',
        { name: name.trim() }
      );
      
      if (existing) {
        throw new Error('Category with this name already exists');
      }
      
      const categoryId = uuidv7();
      await tadaDb.org(orgId).insert('org_categories', {
        id: categoryId,
        name: name.trim(),
        color: color.trim(),
        description: description?.trim() || '',
        created_at: new Date().toISOString()
      });
      
      return this.getOrgCategory(orgId, categoryId);
    });
  },

  /**
   * Get single user category
   */
  async getUserCategory(userId, categoryId) {
    const sql = 'SELECT * FROM categories WHERE id = @categoryId';
    return tadaDb.user(userId).selectOne('categories', sql, { categoryId });
  },

  /**
   * Get single organization category
   */
  async getOrgCategory(orgId, categoryId) {
    const sql = 'SELECT * FROM org_categories WHERE id = @categoryId';
    return tadaDb.org(orgId).selectOne('org_categories', sql, { categoryId });
  },

  /**
   * Update user category
   */
  async updateUserCategory(userId, categoryId, updates) {
    const category = await this.getUserCategory(userId, categoryId);
    if (!category) {
      throw new Error('Category not found');
    }
    
    const allowedFields = ['name', 'color', 'description'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'name' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'color' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'description') {
          updateData[field] = updates[field]?.trim() || '';
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    return tadaDb.user(userId).transaction(async () => {
      // Check for duplicate name if name is being updated
      if (updateData.name && updateData.name !== category.name) {
        const existing = await tadaDb.user(userId).selectOne('categories',
          'SELECT * FROM categories WHERE LOWER(name) = LOWER(@name) AND id != @categoryId',
          { name: updateData.name, categoryId }
        );
        
        if (existing) {
          throw new Error('Category with this name already exists');
        }
      }
      
      const result = await tadaDb.user(userId).update('categories', updateData, { id: categoryId });
      
      if (result.changes === 0) {
        throw new Error('Category not found or no changes made');
      }
      
      return this.getUserCategory(userId, categoryId);
    });
  },

  /**
   * Update organization category
   */
  async updateOrgCategory(orgId, categoryId, updates) {
    const category = await this.getOrgCategory(orgId, categoryId);
    if (!category) {
      throw new Error('Category not found');
    }
    
    const allowedFields = ['name', 'color', 'description'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'name' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'color' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'description') {
          updateData[field] = updates[field]?.trim() || '';
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    return tadaDb.org(orgId).transaction(async () => {
      // Check for duplicate name if name is being updated
      if (updateData.name && updateData.name !== category.name) {
        const existing = await tadaDb.org(orgId).selectOne('org_categories',
          'SELECT * FROM org_categories WHERE LOWER(name) = LOWER(@name) AND id != @categoryId',
          { name: updateData.name, categoryId }
        );
        
        if (existing) {
          throw new Error('Category with this name already exists');
        }
      }
      
      const result = await tadaDb.org(orgId).update('org_categories', updateData, { id: categoryId });
      
      if (result.changes === 0) {
        throw new Error('Category not found or no changes made');
      }
      
      return this.getOrgCategory(orgId, categoryId);
    });
  },

  /**
   * Delete user category
   */
  async deleteUserCategory(userId, categoryId) {
    return tadaDb.user(userId).transaction(async () => {
      // Check if category is in use
      const tasksUsingCategory = await tadaDb.user(userId).selectOne('tasks',
        `SELECT COUNT(*) as count FROM tasks WHERE tags LIKE '%"' || @categoryId || '"%'`,
        { categoryId }
      );
      
      if (tasksUsingCategory.count > 0) {
        throw new Error(`Cannot delete category: ${tasksUsingCategory.count} tasks are using this category`);
      }
      
      const result = await tadaDb.user(userId).delete('categories', { id: categoryId });
      
      return {
        deleted: result.changes > 0
      };
    });
  },

  /**
   * Delete organization category
   */
  async deleteOrgCategory(orgId, categoryId) {
    return tadaDb.org(orgId).transaction(async () => {
      // Check if category is in use
      const tasksUsingCategory = await tadaDb.org(orgId).selectOne('org_tasks',
        `SELECT COUNT(*) as count FROM org_tasks WHERE tags LIKE '%"' || @categoryId || '"%'`,
        { categoryId }
      );
      
      if (tasksUsingCategory.count > 0) {
        throw new Error(`Cannot delete category: ${tasksUsingCategory.count} tasks are using this category`);
      }
      
      const result = await tadaDb.org(orgId).delete('org_categories', { id: categoryId });
      
      return {
        deleted: result.changes > 0
      };
    });
  },

  /**
   * Get category usage statistics
   */
  async getCategoryUsageStats(userId, categoryId, options = {}) {
    const { orgId } = options;
    
    if (orgId) {
      const sql = `
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
          COUNT(DISTINCT project_id) as projects_used
        FROM org_tasks 
        WHERE tags LIKE '%"' || @categoryId || '"%'
      `;
      
      return tadaDb.org(orgId).selectOne('org_tasks', sql, { categoryId });
    } else {
      const sql = `
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
          COUNT(DISTINCT project_id) as projects_used
        FROM tasks 
        WHERE tags LIKE '%"' || @categoryId || '"%'
      `;
      
      return tadaDb.user(userId).selectOne('tasks', sql, { categoryId });
    }
  },

  /**
   * Get categories with usage counts
   */
  async getCategoriesWithUsage(userId, options = {}) {
    const { orgId, sortBy = 'name' } = options;
    
    const validSortFields = ['name', 'created_at', 'usage_count'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';
    
    if (orgId) {
      const sql = `
        SELECT 
          c.*,
          COUNT(t.id) as usage_count
        FROM org_categories c
        LEFT JOIN org_tasks t ON t.tags LIKE '%"' || c.id || '"%'
        GROUP BY c.id, c.name, c.color, c.description, c.created_at
        ORDER BY ${sortField === 'usage_count' ? 'usage_count DESC' : `c.${sortField} ASC`}
      `;
      
      return tadaDb.org(orgId).select('org_categories', sql);
    } else {
      const sql = `
        SELECT 
          c.*,
          COUNT(t.id) as usage_count
        FROM categories c
        LEFT JOIN tasks t ON t.tags LIKE '%"' || c.id || '"%'
        GROUP BY c.id, c.name, c.color, c.description, c.created_at
        ORDER BY ${sortField === 'usage_count' ? 'usage_count DESC' : `c.${sortField} ASC`}
      `;
      
      return tadaDb.user(userId).select('categories', sql);
    }
  },

  /**
   * Get popular categories (most used)
   */
  async getPopularCategories(userId, options = {}) {
    const { orgId, limit = 10 } = options;
    
    const categoriesWithUsage = await this.getCategoriesWithUsage(userId, { 
      orgId, 
      sortBy: 'usage_count' 
    });
    
    return categoriesWithUsage
      .filter(cat => cat.usage_count > 0)
      .slice(0, limit);
  },

  /**
   * Bulk create categories
   */
  async bulkCreateCategories(userId, categoriesData, options = {}) {
    const { orgId } = options;
    
    if (orgId) {
      return tadaDb.org(orgId).transaction(async () => {
        const createdCategories = [];
        
        for (const categoryData of categoriesData) {
          try {
            const category = await this.createOrgCategory(orgId, categoryData);
            createdCategories.push(category);
          } catch (error) {
            // Skip duplicates but continue with others
            if (!error.message.includes('already exists')) {
              throw error;
            }
          }
        }
        
        return createdCategories;
      });
    } else {
      return tadaDb.user(userId).transaction(async () => {
        const createdCategories = [];
        
        for (const categoryData of categoriesData) {
          try {
            const category = await this.createUserCategory(userId, categoryData);
            createdCategories.push(category);
          } catch (error) {
            // Skip duplicates but continue with others
            if (!error.message.includes('already exists')) {
              throw error;
            }
          }
        }
        
        return createdCategories;
      });
    }
  }
};