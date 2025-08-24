import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * SWOT Analysis service layer
 * Business logic for SWOT (Strengths, Weaknesses, Opportunities, Threats) analysis
 */
export const swotService = {
  /**
   * Get SWOT analysis for a project
   */
  async getSwotAnalysis(userId, projectId, options = {}) {
    const { teamId, orgId, category } = options;
    
    let whereConditions = ['project_id = @projectId'];
    const params = { projectId };
    
    if (category) {
      whereConditions.push('category = @category');
      params.category = category;
    }
    
    const sql = `
      SELECT s.*, u.name as author_name
      FROM swot_analysis s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY s.category ASC, s.created_at DESC
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.select('swot_analysis', sql, params);
  },

  /**
   * Create SWOT analysis item
   */
  async createSwotItem(userId, swotData, options = {}) {
    const { teamId, orgId } = options;
    const {
      project_id,
      category,
      title,
      description,
      impact_level = 'medium',
      priority = 'medium'
    } = swotData;
    
    if (!project_id || !category || !title?.trim()) {
      throw new Error('Project ID, category, and title are required');
    }
    
    if (!['strengths', 'weaknesses', 'opportunities', 'threats'].includes(category)) {
      throw new Error('Category must be one of: strengths, weaknesses, opportunities, threats');
    }
    
    const swotId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      await db.insert('swot_analysis', {
        id: swotId,
        project_id,
        user_id: userId,
        category,
        title: title.trim(),
        description: description || '',
        impact_level,
        priority,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      return this.getSwotItem(userId, swotId, options);
    });
  },

  /**
   * Get single SWOT item
   */
  async getSwotItem(userId, swotId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT s.*, u.name as author_name
      FROM swot_analysis s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.id = @swotId
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.selectOne('swot_analysis', sql, { swotId });
  },

  /**
   * Update SWOT item (only by author)
   */
  async updateSwotItem(userId, swotId, updates, options = {}) {
    const { teamId, orgId } = options;
    
    const swotItem = await this.getSwotItem(userId, swotId, options);
    if (!swotItem) {
      throw new Error('SWOT item not found');
    }
    
    if (swotItem.user_id !== userId) {
      throw new Error('Only SWOT item author can edit this item');
    }
    
    const allowedFields = ['title', 'description', 'impact_level', 'priority'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        updateData[field] = updates[field];
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateData.updated_at = new Date().toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const result = await db.update('swot_analysis', updateData, { id: swotId });
    
    if (result.changes === 0) {
      throw new Error('SWOT item not found or no changes made');
    }
    
    return this.getSwotItem(userId, swotId, options);
  },

  /**
   * Delete SWOT item (only by author)
   */
  async deleteSwotItem(userId, swotId, options = {}) {
    const { teamId, orgId } = options;
    
    const swotItem = await this.getSwotItem(userId, swotId, options);
    if (!swotItem) {
      throw new Error('SWOT item not found');
    }
    
    if (swotItem.user_id !== userId) {
      throw new Error('Only SWOT item author can delete this item');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const result = await db.delete('swot_analysis', { id: swotId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Get SWOT summary for project
   */
  async getSwotSummary(userId, projectId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT 
        category,
        COUNT(*) as count,
        COUNT(CASE WHEN impact_level = 'high' THEN 1 END) as high_impact,
        COUNT(CASE WHEN impact_level = 'medium' THEN 1 END) as medium_impact,
        COUNT(CASE WHEN impact_level = 'low' THEN 1 END) as low_impact
      FROM swot_analysis
      WHERE project_id = @projectId
      GROUP BY category
    `;
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    return db.select('swot_analysis', sql, { projectId });
  },

  /**
   * Generate AI-powered SWOT suggestions
   */
  async generateSwotSuggestions(userId, projectId, options = {}) {
    const { teamId, orgId } = options;
    
    // This would integrate with AI service to generate suggestions
    // For now, return placeholder structure
    return {
      strengths: [
        'Strong development team',
        'Clear project vision',
        'Good technical foundation'
      ],
      weaknesses: [
        'Limited budget constraints',
        'Tight timeline',
        'Resource availability'
      ],
      opportunities: [
        'Market demand growth',
        'Technology advancement',
        'Partnership potential'
      ],
      threats: [
        'Competition pressure',
        'Market volatility',
        'Technology changes'
      ]
    };
  },

  /**
   * Bulk create SWOT items from AI suggestions
   */
  async createBulkSwotItems(userId, projectId, swotSuggestions, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    
    return db.transaction(async () => {
      const createdItems = [];
      
      for (const [category, items] of Object.entries(swotSuggestions)) {
        for (const item of items) {
          const swotData = {
            project_id: projectId,
            category,
            title: typeof item === 'string' ? item : item.title,
            description: typeof item === 'string' ? '' : (item.description || ''),
            impact_level: typeof item === 'string' ? 'medium' : (item.impact_level || 'medium'),
            priority: typeof item === 'string' ? 'medium' : (item.priority || 'medium')
          };
          
          const created = await this.createSwotItem(userId, swotData, options);
          createdItems.push(created);
        }
      }
      
      return createdItems;
    });
  }
};