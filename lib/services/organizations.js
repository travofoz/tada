import { tadaDb } from '../database/tada-db.js';

/**
 * Organizations Service
 * Handles organization management and membership
 * @module OrganizationsService
 */
export const organizationService = {
  /**
   * Get organization by ID
   * @param {string} orgId - Organization ID
   * @returns {Promise<Object|null>} Organization object or null
   */
  async getOrganization(orgId) {
    const db = tadaDb.system;
    return db.selectOne('organizations', { where: { id: orgId } });
  },

  /**
   * Get organizations for user
   * @param {string} userId - User ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=50] - Max results to return
   * @returns {Promise<Array>} Array of organizations
   */
  async getUserOrganizations(userId, options = {}) {
    const { limit = 50 } = options;
    const db = tadaDb.system;
    
    // Get user's organization memberships
    const memberships = db.select('organization_members', {
      where: { user_id: userId },
      limit
    });
    
    // Get organization details
    const orgIds = memberships.map(m => m.organization_id);
    if (orgIds.length === 0) return [];
    
    return db.select('organizations', {
      where: { id: { 'IN': orgIds } }
    });
  },

  /**
   * Create new organization
   * @param {string} userId - Creator user ID
   * @param {Object} orgData - Organization data
   * @param {string} orgData.name - Organization name
   * @param {string} [orgData.description] - Organization description
   * @param {Object} [orgData.settings] - Organization settings
   * @returns {Promise<Object>} Created organization
   */
  async createOrganization(userId, orgData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.system;
    
    const organization = {
      id: uuidv7(),
      name: orgData.name,
      description: orgData.description || null,
      settings: JSON.stringify(orgData.settings || {}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Create organization
    db.insert('organizations', organization);
    
    // Add creator as admin
    const membership = {
      id: uuidv7(),
      organization_id: organization.id,
      user_id: userId,
      role: 'admin',
      joined_at: new Date().toISOString()
    };
    
    db.insert('organization_members', membership);
    
    return organization;
  },

  /**
   * Update organization
   * @param {string} orgId - Organization ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated organization
   */
  async updateOrganization(orgId, updates) {
    const db = tadaDb.system;
    
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    db.update('organizations', updateData, { id: orgId });
    return db.selectOne('organizations', { where: { id: orgId } });
  },

  /**
   * Get organization members
   * @param {string} orgId - Organization ID
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=100] - Max results to return
   * @returns {Promise<Array>} Array of members with user details
   */
  async getOrganizationMembers(orgId, options = {}) {
    const { limit = 100 } = options;
    const db = tadaDb.system;
    
    const memberships = db.select('organization_members', {
      where: { organization_id: orgId },
      limit
    });
    
    // Get user details for each member
    const userIds = memberships.map(m => m.user_id);
    const users = userIds.length > 0 ? db.select('users', {
      where: { id: { 'IN': userIds } }
    }) : [];
    
    // Combine membership and user data
    return memberships.map(membership => {
      const user = users.find(u => u.id === membership.user_id);
      return {
        ...membership,
        user: user ? {
          id: user.id,
          email: user.email,
          name: user.name
        } : null
      };
    });
  },

  /**
   * Add member to organization
   * @param {string} orgId - Organization ID
   * @param {string} userId - User ID to add
   * @param {string} [role='member'] - Member role (admin, member)
   * @returns {Promise<Object>} Created membership
   */
  async addMember(orgId, userId, role = 'member') {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.system;
    
    const membership = {
      id: uuidv7(),
      organization_id: orgId,
      user_id: userId,
      role,
      joined_at: new Date().toISOString()
    };

    db.insert('organization_members', membership);
    return membership;
  },

  /**
   * Remove member from organization
   * @param {string} orgId - Organization ID
   * @param {string} userId - User ID to remove
   * @returns {Promise<boolean>} Success status
   */
  async removeMember(orgId, userId) {
    const db = tadaDb.system;
    
    const result = db.delete('organization_members', {
      organization_id: orgId,
      user_id: userId
    });
    
    return result.changes > 0;
  },

  /**
   * Update member role
   * @param {string} orgId - Organization ID
   * @param {string} userId - User ID
   * @param {string} newRole - New role (admin, member)
   * @returns {Promise<Object>} Updated membership
   */
  async updateMemberRole(orgId, userId, newRole) {
    const db = tadaDb.system;
    
    db.update('organization_members', 
      { role: newRole }, 
      { organization_id: orgId, user_id: userId }
    );
    
    return db.selectOne('organization_members', {
      where: { organization_id: orgId, user_id: userId }
    });
  }
};