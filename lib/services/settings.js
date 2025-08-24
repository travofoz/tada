import { tadaDb } from '@/lib/database/tada-db';

/**
 * Settings service layer
 * Business logic for user and organization settings
 */
export const settingsService = {
  /**
   * Get user setting
   */
  async getUserSetting(userId, key) {
    return tadaDb.user(userId).selectOne('user_settings', { 
      where: { key } 
    });
  },

  /**
   * Set user setting
   */
  async setUserSetting(userId, key, value) {
    const now = new Date().toISOString();
    
    return tadaDb.user(userId).transaction(async () => {
      const existing = await this.getUserSetting(userId, key);
      
      if (existing) {
        return tadaDb.user(userId).update('user_settings', 
          { value, updated_at: now },
          { key }
        );
      } else {
        return tadaDb.user(userId).insert('user_settings', {
          key,
          value,
          created_at: now,
          updated_at: now
        });
      }
    });
  },

  /**
   * Get org setting
   */
  async getOrgSetting(orgId, key) {
    return tadaDb.org(orgId).selectOne('org_settings', { 
      where: { key } 
    });
  },

  /**
   * Set org setting
   */
  async setOrgSetting(orgId, key, value) {
    const now = new Date().toISOString();
    
    return tadaDb.org(orgId).transaction(async () => {
      const existing = await this.getOrgSetting(orgId, key);
      
      if (existing) {
        return tadaDb.org(orgId).update('org_settings', 
          { value, updated_at: now },
          { key }
        );
      } else {
        return tadaDb.org(orgId).insert('org_settings', {
          key,
          value,
          updated_at: now
        });
      }
    });
  }
};