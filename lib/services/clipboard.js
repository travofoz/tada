import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Clipboard service layer
 * Business logic for clipboard/snippet management
 */
export const clipboardService = {
  /**
   * Get all clipboard items for user
   */
  async getUserItems(userId, options = {}) {
    const { limit = 50, teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const queryObj = {
      orderBy: { created_at: 'desc' },
      limit
    };
    
    // Add user filter for org/team contexts
    if (orgId || teamId) {
      queryObj.where = { user_id: userId };
    }
    
    return db.select('clipboard_items', queryObj);
  },

  /**
   * Search clipboard items
   */
  async searchItems(userId, query, options = {}) {
    const { limit = 50, teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    if (!query?.trim()) {
      return this.getUserItems(userId, options);
    }
    
    const searchTerm = `%${query.trim()}%`;
    const whereConditions = {
      'title LIKE @searchTerm OR content LIKE @searchTerm': null
    };
    
    // Add user filter for org/team contexts
    if (orgId || teamId) {
      whereConditions.user_id = userId;
    }
    
    return db.select('clipboard_items', {
      where: whereConditions,
      orderBy: { created_at: 'desc' },
      limit,
      params: { searchTerm }
    });
  },

  /**
   * Get clipboard items by type
   */
  async getItemsByType(userId, contentType, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const queryObj = {
      where: { content_type: contentType },
      orderBy: { created_at: 'desc' }
    };
    
    // Add user filter for org/team contexts
    if (orgId || teamId) {
      queryObj.where.user_id = userId;
    }
    
    return db.select('clipboard_items', queryObj);
  },

  /**
   * Get favorite clipboard items
   */
  async getFavorites(userId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const queryObj = {
      where: { is_favorite: 1 },
      orderBy: { created_at: 'desc' }
    };
    
    // Add user filter for org/team contexts
    if (orgId || teamId) {
      queryObj.where.user_id = userId;
    }
    
    return db.select('clipboard_items', queryObj);
  },

  /**
   * Create new clipboard item
   */
  async createItem(userId, itemData, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const { title, content, contentType = 'text', tags = [] } = itemData;
    
    if (!content?.trim()) {
      throw new Error('Content is required');
    }
    
    // Auto-detect content type if not specified
    let finalContentType = contentType;
    if (contentType === 'text' && content.includes('://')) {
      finalContentType = 'url';
    }
    
    // Auto-generate title if not provided
    let finalTitle = title;
    if (!title && finalContentType === 'url') {
      try {
        const url = new URL(content);
        finalTitle = url.hostname;
      } catch {
        finalTitle = content.substring(0, 50) + (content.length > 50 ? '...' : '');
      }
    } else if (!title) {
      finalTitle = content.substring(0, 50) + (content.length > 50 ? '...' : '');
    }
    
    const clipboardData = {
      title: finalTitle,
      content: content.trim(),
      content_type: finalContentType,
      tags: JSON.stringify(tags),
      is_favorite: 0
    };
    
    // Add user_id for org/team contexts
    if (orgId || teamId) {
      clipboardData.user_id = userId;
    }
    
    return db.insert('clipboard_items', clipboardData);
  },

  /**
   * Get clipboard item by ID
   */
  async getItem(userId, itemId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const queryObj = { where: { id: itemId } };
    
    // Add user filter for org/team contexts
    if (orgId || teamId) {
      queryObj.where.user_id = userId;
    }
    
    const item = await db.selectOne('clipboard_items', queryObj);
    if (!item) {
      throw new Error('Clipboard item not found');
    }
    
    return item;
  },

  /**
   * Update clipboard item
   */
  async updateItem(userId, itemId, updates, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const allowedFields = ['title', 'content', 'content_type', 'tags', 'is_favorite'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'tags' && Array.isArray(updates[field])) {
          updateData[field] = JSON.stringify(updates[field]);
        } else if (field === 'is_favorite') {
          updateData[field] = updates[field] ? 1 : 0;
        } else {
          updateData[field] = updates[field];
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    const whereConditions = { id: itemId };
    if (orgId || teamId) {
      whereConditions.user_id = userId;
    }
    
    const result = await db.update('clipboard_items', updateData, whereConditions);
    
    if (result.changes === 0) {
      throw new Error('Clipboard item not found or no changes made');
    }
    
    return this.getItem(userId, itemId, options);
  },

  /**
   * Delete clipboard item
   */
  async deleteItem(userId, itemId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const whereConditions = { id: itemId };
    if (orgId || teamId) {
      whereConditions.user_id = userId;
    }
    
    const result = await db.delete('clipboard_items', whereConditions);
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Increment use count for clipboard item
   */
  async incrementUseCount(userId, itemId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    // First get current use count
    const item = await this.getItem(userId, itemId, options);
    const newUseCount = (item.use_count || 0) + 1;
    
    const whereConditions = { id: itemId };
    if (orgId || teamId) {
      whereConditions.user_id = userId;
    }
    
    const result = await db.update('clipboard_items', 
      { 
        use_count: newUseCount,
        last_used_at: new Date().toISOString()
      }, 
      whereConditions
    );
    
    if (result.changes === 0) {
      throw new Error('Clipboard item not found');
    }
    
    return this.getItem(userId, itemId, options);
  },

  /**
   * Get clipboard statistics
   */
  async getStats(userId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    const queryObj = {};
    if (orgId || teamId) {
      queryObj.where = { user_id: userId };
    }
    
    // Get total counts by type
    const totalItems = await db.select('clipboard_items', {
      fields: ['COUNT(*) as total'],
      ...queryObj
    });
    
    const textItems = await db.select('clipboard_items', {
      fields: ['COUNT(*) as count'],
      where: { 
        content_type: 'text',
        ...(queryObj.where || {})
      }
    });
    
    const urlItems = await db.select('clipboard_items', {
      fields: ['COUNT(*) as count'],
      where: { 
        content_type: 'url',
        ...(queryObj.where || {})
      }
    });
    
    const favoriteItems = await db.select('clipboard_items', {
      fields: ['COUNT(*) as count'],
      where: { 
        is_favorite: 1,
        ...(queryObj.where || {})
      }
    });
    
    return {
      total: totalItems[0]?.total || 0,
      byType: {
        text: textItems[0]?.count || 0,
        url: urlItems[0]?.count || 0
      },
      favorites: favoriteItems[0]?.count || 0
    };
  }
};