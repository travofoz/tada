import { tadaDb } from '../database/tada-db.js';
import { uuidv7 } from 'uuidv7';

/**
 * Teams service layer
 * Business logic for team operations (personal teams and org teams)
 */
export const teamService = {
  /**
   * Get user's personal teams
   */
  async getPersonalTeams(userId, options = {}) {
    const { orderBy = 'created_at', direction = 'desc' } = options;
    
    const sql = `
      SELECT t.*, 
        (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) as member_count
      FROM teams t
      WHERE t.created_by = @userId
      ORDER BY t.${orderBy} ${direction.toUpperCase()}
    `;
    
    return tadaDb.teams.select('teams', sql, { userId });
  },

  /**
   * Get teams user is member of
   */
  async getTeamMemberships(userId, options = {}) {
    const { orderBy = 'joined_at', direction = 'desc' } = options;
    
    const sql = `
      SELECT t.*, tm.role, tm.joined_at,
        (SELECT COUNT(*) FROM team_members tm2 WHERE tm2.team_id = t.id) as member_count
      FROM teams t
      JOIN team_members tm ON t.id = tm.team_id
      WHERE tm.user_id = @userId
      ORDER BY tm.${orderBy} ${direction.toUpperCase()}
    `;
    
    return tadaDb.teams.select('teams', sql, { userId });
  },

  /**
   * Get single team by ID
   */
  async getTeam(userId, teamId) {
    const sql = `
      SELECT t.*,
        (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) as member_count,
        (SELECT role FROM team_members tm WHERE tm.team_id = t.id AND tm.user_id = @userId) as user_role
      FROM teams t
      WHERE t.id = @teamId
    `;
    
    return tadaDb.teams.selectOne('teams', sql, { userId, teamId });
  },

  /**
   * Create new personal team
   */
  async createTeam(userId, teamData) {
    const {
      name,
      description = '',
      slug,
      is_public = false
    } = teamData;
    
    // Validate required fields
    if (!name?.trim()) {
      throw new Error('Team name is required');
    }
    
    if (!slug?.trim()) {
      throw new Error('Team slug is required');
    }
    
    // Check if slug is unique
    const existingTeam = await tadaDb.teams.selectOne('teams', {
      where: { slug },
      fields: ['id']
    });
    if (existingTeam) {
      throw new Error('Team slug already exists');
    }
    
    const teamId = uuidv7();
    
    return tadaDb.teams.transaction(async () => {
      // Create team
      await tadaDb.teams.insert('teams', {
        id: teamId,
        name: name.trim(),
        description,
        slug: slug.trim().toLowerCase(),
        is_public: is_public ? 1 : 0,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      // Add creator as owner
      await this.addTeamMember(userId, teamId, userId, 'owner');
      
      // Return created team
      return this.getTeam(userId, teamId);
    });
  },

  /**
   * Update team (only by owner/admin)
   */
  async updateTeam(userId, teamId, updates) {
    // Check if user has permission
    const team = await this.getTeam(userId, teamId);
    if (!team) {
      throw new Error('Team not found');
    }
    
    if (team.created_by !== userId && team.user_role !== 'owner' && team.user_role !== 'admin') {
      throw new Error('Only team owners and admins can update team settings');
    }
    
    const allowedFields = ['name', 'description', 'slug', 'is_public'];
    
    // Handle slug uniqueness check
    if (updates.slug && updates.slug !== team.slug) {
      const existingTeam = tadaDb.teams.selectOne('teams', `SELECT id FROM teams WHERE slug = ? AND id != ?`, [updates.slug, teamId]);
      if (existingTeam) {
        throw new Error('Team slug already exists');
      }
    }
    
    // Build update data
    const updateData = {};
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'is_public') {
          updateData[field] = updates[field] ? 1 : 0;
        } else {
          updateData[field] = updates[field];
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    updateData.updated_at = new Date().toISOString();
    
    const result = await tadaDb.teams.update('teams', updateData, { id: teamId });
    
    if (result.changes === 0) {
      throw new Error('Team not found or no changes made');
    }
    
    // Return updated team
    return this.getTeam(userId, teamId);
  },

  /**
   * Delete team (only by owner)
   */
  async deleteTeam(userId, teamId) {
    const team = await this.getTeam(userId, teamId);
    if (!team) {
      throw new Error('Team not found');
    }
    
    if (team.created_by !== userId) {
      throw new Error('Only team owner can delete the team');
    }
    
    return tadaDb.teams.transaction(async () => {
      // Delete team members first
      await tadaDb.teams.delete('team_members', { team_id: teamId });
      
      // Delete team
      const result = await tadaDb.teams.delete('teams', { id: teamId });
      
      return {
        deleted: result.changes > 0
      };
    });
  },

  /**
   * Get team members
   */
  async getTeamMembers(userId, teamId) {
    // Check if user is team member
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership) {
      throw new Error('You are not a member of this team');
    }
    
    const sql = `
      SELECT tm.*, u.name, u.email, u.role as system_role
      FROM team_members tm
      JOIN users u ON tm.user_id = u.id
      WHERE tm.team_id = ?
      ORDER BY tm.joined_at ASC
    `;
    
    return tadaDb.teams.select('team_members', sql, [teamId]);
  },

  /**
   * Add team member
   */
  async addTeamMember(userId, teamId, newUserId, role = 'member') {
    // Check if requester has permission
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      throw new Error('Only team owners and admins can add members');
    }
    
    // Check if user already member
    const existingMember = tadaDb.teams.selectOne('team_members', `SELECT id FROM team_members WHERE team_id = ? AND user_id = ?`, [teamId, newUserId]);
    if (existingMember) {
      throw new Error('User is already a team member');
    }
    
    // Validate new user exists
    const user = tadaDb.system.selectOne('users', `SELECT id FROM users WHERE id = ?`, [newUserId]);
    if (!user) {
      throw new Error('User not found');
    }
    
    const memberId = uuidv7();
    
    await tadaDb.teams.insert('team_members', {
      id: memberId,
      team_id: teamId,
      user_id: newUserId,
      role,
      joined_at: new Date().toISOString()
    });
    
    return this.getTeamMembers(userId, teamId);
  },

  /**
   * Update team member role
   */
  async updateTeamMemberRole(userId, teamId, targetUserId, newRole) {
    // Check if requester has permission
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership || membership.role !== 'owner') {
      throw new Error('Only team owner can change member roles');
    }
    
    // Can't change owner role
    const targetMembership = tadaDb.teams.selectOne('team_members', `SELECT role FROM team_members WHERE team_id = ? AND user_id = ?`, [teamId, targetUserId]);
    if (!targetMembership) {
      throw new Error('User is not a team member');
    }
    
    if (targetMembership.role === 'owner') {
      throw new Error('Cannot change owner role');
    }
    
    const result = await tadaDb.teams.update('team_members', { role: newRole }, { team_id: teamId, user_id: targetUserId });
    
    if (result.changes === 0) {
      throw new Error('Member not found or no changes made');
    }
    
    return this.getTeamMembers(userId, teamId);
  },

  /**
   * Remove team member
   */
  async removeTeamMember(userId, teamId, targetUserId) {
    // Check if requester has permission
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      throw new Error('Only team owners and admins can remove members');
    }
    
    // Can't remove owner
    const targetMembership = tadaDb.teams.selectOne('team_members', `SELECT role FROM team_members WHERE team_id = ? AND user_id = ?`, [teamId, targetUserId]);
    if (!targetMembership) {
      throw new Error('User is not a team member');
    }
    
    if (targetMembership.role === 'owner') {
      throw new Error('Cannot remove team owner');
    }
    
    const result = await tadaDb.teams.delete('team_members', { team_id: teamId, user_id: targetUserId });
    
    return {
      removed: result.changes > 0
    };
  },

  /**
   * Leave team (self-removal)
   */
  async leaveTeam(userId, teamId) {
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership) {
      throw new Error('You are not a member of this team');
    }
    
    if (membership.role === 'owner') {
      throw new Error('Team owner cannot leave team. Transfer ownership or delete team.');
    }
    
    const result = await tadaDb.teams.delete('team_members', { team_id: teamId, user_id: userId });
    
    return {
      left: result.changes > 0
    };
  },

  /**
   * Get team statistics
   */
  async getTeamStats(userId, teamId) {
    // Check if user is team member
    const membership = tadaDb.teams.selectOne('team_members', { where: { team_id: teamId, user_id: userId }, fields: ["role"] });
    if (!membership) {
      throw new Error('You are not a member of this team');
    }
    
    const sql = `
      SELECT 
        (SELECT COUNT(*) FROM team_members WHERE team_id = ?) as total_members,
        (SELECT COUNT(*) FROM team_members WHERE team_id = ? AND role = 'owner') as owners,
        (SELECT COUNT(*) FROM team_members WHERE team_id = ? AND role = 'admin') as admins,
        (SELECT COUNT(*) FROM team_members WHERE team_id = ? AND role = 'member') as members
    `;
    
    return tadaDb.teams.selectOne('team_members', sql, [teamId, teamId, teamId, teamId]);
  }
};