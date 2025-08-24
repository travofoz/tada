import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';
import { userResolver } from './user-resolver.js';

/**
 * Organizations service layer
 * Business logic for organization management and membership
 */
export const organizationService = {
  /**
   * Create new organization
   */
  async createOrganization(creatorUserId, orgData) {
    const {
      name,
      slug = null,
      description = '',
      settings = {}
    } = orgData;
    
    if (!name?.trim()) {
      throw new Error('Organization name is required');
    }
    
    return tadaDb.system.transaction(async () => {
      // Generate slug if not provided
      const orgSlug = slug?.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      // Check for duplicate slug
      const existingOrg = await tadaDb.system.selectOne('organizations',
        'SELECT * FROM organizations WHERE slug = @slug',
        { slug: orgSlug }
      );
      
      if (existingOrg) {
        throw new Error(`Organization slug '${orgSlug}' is already taken`);
      }
      
      const orgId = uuidv7();
      
      // Create organization
      await tadaDb.system.insert('organizations', {
        id: orgId,
        name: name.trim(),
        slug: orgSlug,
        description: description?.trim() || '',
        settings: typeof settings === 'string' ? settings : JSON.stringify(settings),
        created_by_user_id: creatorUserId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      // Add creator as owner
      await this.addOrganizationMember(orgId, creatorUserId, 'owner', {
        added_by_user_id: creatorUserId
      });
      
      return this.getOrganization(orgId);
    });
  },

  /**
   * Get organization by ID
   */
  async getOrganization(orgId) {
    const sql = 'SELECT * FROM organizations WHERE id = @orgId';
    return tadaDb.system.selectOne('organizations', sql, { orgId });
  },

  /**
   * Get organization by slug
   */
  async getOrganizationBySlug(slug) {
    const sql = 'SELECT * FROM organizations WHERE slug = @slug';
    return tadaDb.system.selectOne('organizations', sql, { slug });
  },

  /**
   * Get organizations for user
   */
  async getUserOrganizations(userId, options = {}) {
    const { role, isActive = true, limit } = options;
    
    let whereConditions = ['om.user_id = @userId'];
    const params = { userId };
    
    if (role) {
      whereConditions.push('om.role = @role');
      params.role = role;
    }
    
    if (isActive) {
      whereConditions.push('o.is_active = 1');
    }
    
    let sql = `
      SELECT o.*, om.role, om.joined_at
      FROM organizations o
      INNER JOIN organization_members om ON o.id = om.org_id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY om.joined_at DESC
    `;
    
    if (limit) {
      sql += ' LIMIT @limit';
      params.limit = limit;
    }
    
    return tadaDb.system.select('organizations', sql, params);
  },

  /**
   * Update organization
   */
  async updateOrganization(orgId, updates, updatedByUserId) {
    const org = await this.getOrganization(orgId);
    if (!org) {
      throw new Error('Organization not found');
    }
    
    // Verify user has admin permission
    await this.requireOrganizationPermission(orgId, updatedByUserId, ['owner', 'admin']);
    
    const allowedFields = ['name', 'description', 'settings', 'is_active'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'name' && updates[field]) {
          updateData[field] = updates[field].trim();
        } else if (field === 'description') {
          updateData[field] = updates[field]?.trim() || '';
        } else if (field === 'settings') {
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
    
    const result = await tadaDb.system.update('organizations', updateData, { id: orgId });
    
    if (result.changes === 0) {
      throw new Error('Organization not found or no changes made');
    }
    
    return this.getOrganization(orgId);
  },

  /**
   * Delete organization (soft delete)
   */
  async deleteOrganization(orgId, deletedByUserId) {
    // Verify user has owner permission
    await this.requireOrganizationPermission(orgId, deletedByUserId, ['owner']);
    
    return tadaDb.system.transaction(async () => {
      // Soft delete organization
      const result = await tadaDb.system.update('organizations', 
        { 
          is_active: 0,
          updated_at: new Date().toISOString()
        },
        { id: orgId }
      );
      
      if (result.changes === 0) {
        throw new Error('Organization not found');
      }
      
      return {
        deleted: true,
        message: 'Organization deactivated (soft delete)'
      };
    });
  },

  /**
   * Add organization member
   */
  async addOrganizationMember(orgId, userId, role = 'member', options = {}) {
    const { added_by_user_id } = options;
    
    // Verify organization exists
    const org = await this.getOrganization(orgId);
    if (!org || !org.is_active) {
      throw new Error('Organization not found or inactive');
    }
    
    // Verify inviter has permission (except for initial creation)
    if (added_by_user_id && added_by_user_id !== userId) {
      await this.requireOrganizationPermission(orgId, added_by_user_id, ['owner', 'admin']);
    }
    
    return tadaDb.system.transaction(async () => {
      // Check if user is already a member
      const existingMembership = await tadaDb.system.selectOne('organization_members',
        'SELECT * FROM organization_members WHERE org_id = @orgId AND user_id = @userId',
        { orgId, userId }
      );
      
      if (existingMembership) {
        throw new Error('User is already a member of this organization');
      }
      
      const membershipId = uuidv7();
      
      await tadaDb.system.insert('organization_members', {
        id: membershipId,
        org_id: orgId,
        user_id: userId,
        role,
        permissions: '{}', // Default empty permissions
        joined_at: new Date().toISOString()
      });
      
      return this.getOrganizationMember(orgId, userId);
    });
  },

  /**
   * Get organization member
   */
  async getOrganizationMember(orgId, userId) {
    const sql = `
      SELECT * FROM organization_members
      WHERE org_id = @orgId AND user_id = @userId
    `;
    
    const member = await tadaDb.system.selectOne('organization_members', sql, { orgId, userId });
    
    if (!member) return null;
    
    // Enrich with user info from system database
    const [enrichedMember] = await userResolver.enrichWithUserInfo([member]);
    return enrichedMember;
  },

  /**
   * Get organization members
   */
  async getOrganizationMembers(orgId, options = {}) {
    const { role, limit } = options;
    
    let whereConditions = ['om.org_id = @orgId'];
    const params = { orgId };
    
    if (role) {
      whereConditions.push('om.role = @role');
      params.role = role;
    }
    
    let sql = `
      SELECT * FROM organization_members
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY joined_at ASC
    `;
    
    if (limit) {
      sql += ' LIMIT @limit';
      params.limit = limit;
    }
    
    const members = await tadaDb.system.select('organization_members', sql, params);
    
    // Enrich with user info from system database
    return userResolver.enrichWithUserInfo(members);
  },

  /**
   * Update organization member role
   */
  async updateOrganizationMember(orgId, userId, updates, updatedByUserId) {
    // Verify updater has permission
    await this.requireOrganizationPermission(orgId, updatedByUserId, ['owner', 'admin']);
    
    const member = await this.getOrganizationMember(orgId, userId);
    if (!member) {
      throw new Error('Organization member not found');
    }
    
    // Prevent owner from demoting themselves if they're the only owner
    if (member.role === 'owner' && updates.role !== 'owner' && userId === updatedByUserId) {
      const owners = await this.getOrganizationMembers(orgId, { role: 'owner' });
      if (owners.length === 1) {
        throw new Error('Cannot demote the only organization owner');
      }
    }
    
    const allowedFields = ['role', 'permissions'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'permissions') {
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
    
    const result = await tadaDb.system.update('organization_members', updateData, {
      org_id: orgId,
      user_id: userId
    });
    
    if (result.changes === 0) {
      throw new Error('Organization member not found or no changes made');
    }
    
    return this.getOrganizationMember(orgId, userId);
  },

  /**
   * Remove organization member
   */
  async removeOrganizationMember(orgId, userId, removedByUserId) {
    const member = await this.getOrganizationMember(orgId, userId);
    if (!member) {
      throw new Error('Organization member not found');
    }
    
    // Verify permission (owners can remove anyone, admins can remove non-owners, users can remove themselves)
    if (userId !== removedByUserId) {
      const remover = await this.getOrganizationMember(orgId, removedByUserId);
      if (!remover) {
        throw new Error('Permission denied');
      }
      
      if (remover.role === 'admin' && member.role === 'owner') {
        throw new Error('Admins cannot remove owners');
      }
      
      if (!['owner', 'admin'].includes(remover.role)) {
        throw new Error('Permission denied');
      }
    }
    
    // Prevent removing the last owner
    if (member.role === 'owner') {
      const owners = await this.getOrganizationMembers(orgId, { role: 'owner' });
      if (owners.length === 1) {
        throw new Error('Cannot remove the last organization owner');
      }
    }
    
    const result = await tadaDb.system.delete('organization_members', {
      org_id: orgId,
      user_id: userId
    });
    
    return {
      removed: result.changes > 0
    };
  },

  /**
   * Check if user has organization permission
   */
  async hasOrganizationPermission(orgId, userId, requiredRoles = []) {
    const member = await this.getOrganizationMember(orgId, userId);
    
    if (!member) {
      return false;
    }
    
    if (requiredRoles.length === 0) {
      return true; // Just membership required
    }
    
    return requiredRoles.includes(member.role);
  },

  /**
   * Require organization permission (throws if denied)
   */
  async requireOrganizationPermission(orgId, userId, requiredRoles = []) {
    const hasPermission = await this.hasOrganizationPermission(orgId, userId, requiredRoles);
    
    if (!hasPermission) {
      throw new Error(`Access denied. Required roles: ${requiredRoles.join(', ')}`);
    }
    
    return true;
  },

  /**
   * Get organization statistics
   */
  async getOrganizationStats(orgId) {
    const org = await this.getOrganization(orgId);
    if (!org) {
      throw new Error('Organization not found');
    }
    
    const memberStats = await tadaDb.system.selectOne('organization_members',
      `SELECT 
        COUNT(*) as total_members,
        COUNT(CASE WHEN role = 'owner' THEN 1 END) as owners,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
        COUNT(CASE WHEN role = 'member' THEN 1 END) as members
      FROM organization_members 
      WHERE org_id = @orgId`,
      { orgId }
    );
    
    // Note: Project/task stats would come from org database
    // This is just membership stats from system database
    
    return {
      organization: org,
      membership: memberStats,
      created_days_ago: Math.floor((new Date() - new Date(org.created_at)) / (1000 * 60 * 60 * 24))
    };
  }
};