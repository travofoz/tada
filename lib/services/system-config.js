import { tadaDb } from '../database/tada-db.js';

/**
 * System Configuration Service
 * Handles system-wide settings and configuration
 * @module SystemConfigService
 */
export const systemConfigService = {
  /**
   * Get system configuration
   * @returns {Promise<Object>} System configuration
   */
  async getSystemConfig() {
    const db = tadaDb.system;
    
    const configs = db.select('system_config', {});
    
    // Convert array of key-value pairs to object
    const config = {};
    configs.forEach(item => {
      try {
        config[item.key] = JSON.parse(item.value);
      } catch {
        config[item.key] = item.value;
      }
    });

    return config;
  },

  /**
   * Update system configuration
   * @param {Object} configUpdates - Configuration updates
   * @returns {Promise<Object>} Updated configuration
   */
  async updateSystemConfig(configUpdates) {
    const db = tadaDb.system;
    const { uuidv7 } = require('uuidv7');
    
    for (const [key, value] of Object.entries(configUpdates)) {
      const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
      
      // Try to update existing config
      const existing = db.selectOne('system_config', { where: { key } });
      
      if (existing) {
        db.update('system_config', 
          { value: serializedValue, updated_at: new Date().toISOString() }, 
          { key }
        );
      } else {
        db.insert('system_config', {
          id: uuidv7(),
          key,
          value: serializedValue,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
    }

    return this.getSystemConfig();
  }
};