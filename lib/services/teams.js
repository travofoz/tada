import { tadaDb } from '../database/tada-db.js';

/**
 * Teams Service
 * Handles team management and collaboration
 * @module TeamsService
 */
export const teamsService = {
  /**
   * Get team by ID
   * @param {string} teamId - Team ID
   * @returns {Promise<Object|null>} Team object or null
   */
  async getTeam(teamId) {
    const db = tadaDb.teams;
    return db.selectOne('teams', { where: { id: teamId } });
  },

  /**
   * Create new team
   * @param {string} userId - Creator user ID
   * @param {Object} teamData - Team data
   * @param {string} teamData.name - Team name
   * @param {string} [teamData.description] - Team description
   * @param {string} [teamData.organization_id] - Organization ID
   * @returns {Promise<Object>} Created team
   */
  async createTeam(userId, teamData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.teams;
    
    const team = {
      id: uuidv7(),
      name: teamData.name,
      description: teamData.description || null,
      organization_id: teamData.organization_id || null,
      settings: JSON.stringify({}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    db.insert('teams', team);
    
    // Add creator as admin
    const membership = {
      id: uuidv7(),
      team_id: team.id,
      user_id: userId,
      role: 'admin',
      joined_at: new Date().toISOString()
    };
    
    db.insert('team_members', membership);
    
    return team;
  },

  /**
   * Get teams for user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Array of teams
   */
  async getUserTeams(userId) {
    const db = tadaDb.teams;
    
    const memberships = db.select('team_members', {
      where: { user_id: userId }
    });
    
    const teamIds = memberships.map(m => m.team_id);
    if (teamIds.length === 0) return [];
    
    return db.select('teams', {
      where: { id: { 'IN': teamIds } }
    });
  }
};