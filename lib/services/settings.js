import { tadaDb } from '../database/tada-db.js';

/**
 * Settings Service
 * Handles user, team, and organization settings
 * @module SettingsService
 */
export const settingsService = {
  /**
   * Get user settings
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User settings
   */
  async getUserSettings(userId) {
    const db = tadaDb.system;
    const user = db.selectOne('users', { where: { id: userId } });
    
    if (!user) {
      throw new Error('User not found');
    }
    
    return {
      theme: user.theme || 'default',
      notifications: JSON.parse(user.notification_settings || '{"email": true, "browser": true}'),
      privacy: JSON.parse(user.privacy_settings || '{"profile_visibility": "private"}'),
      preferences: JSON.parse(user.preferences || '{}')
    };
  },

  /**
   * Update user settings
   * @param {string} userId - User ID
   * @param {Object} settings - Settings to update
   * @returns {Promise<Object>} Updated settings
   */
  async updateUserSettings(userId, settings) {
    const db = tadaDb.system;
    
    const updateData = {};
    if (settings.theme) updateData.theme = settings.theme;
    if (settings.notifications) updateData.notification_settings = JSON.stringify(settings.notifications);
    if (settings.privacy) updateData.privacy_settings = JSON.stringify(settings.privacy);
    if (settings.preferences) updateData.preferences = JSON.stringify(settings.preferences);
    
    updateData.updated_at = new Date().toISOString();
    
    db.update('users', updateData, { id: userId });
    return this.getUserSettings(userId);
  },

  /**
   * Get organization settings
   * @param {string} orgId - Organization ID
   * @returns {Promise<Object>} Organization settings
   */
  async getOrganizationSettings(orgId) {
    const db = tadaDb.system;
    const org = db.selectOne('organizations', { where: { id: orgId } });
    
    if (!org) {
      throw new Error('Organization not found');
    }
    
    return JSON.parse(org.settings || '{}');
  },

  /**
   * Update organization settings
   * @param {string} orgId - Organization ID
   * @param {Object} settings - Settings to update
   * @returns {Promise<Object>} Updated settings
   */
  async updateOrganizationSettings(orgId, settings) {
    const db = tadaDb.system;
    
    const updateData = {
      settings: JSON.stringify(settings),
      updated_at: new Date().toISOString()
    };
    
    db.update('organizations', updateData, { id: orgId });
    return settings;
  }
};