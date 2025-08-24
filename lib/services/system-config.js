import { tadaDb } from '@/lib/database/tada-db';

/**
 * System Configuration service layer
 * Business logic for system-wide configuration management
 */
export const systemConfigService = {
  /**
   * Get configuration value by key
   */
  async getConfig(key) {
    const sql = 'SELECT * FROM system_config WHERE key = @key';
    const config = await tadaDb.system.selectOne('system_config', sql, { key });
    
    if (!config) {
      return null;
    }
    
    // Parse JSON values
    try {
      return {
        ...config,
        parsed_value: JSON.parse(config.value)
      };
    } catch {
      return {
        ...config,
        parsed_value: config.value
      };
    }
  },

  /**
   * Get multiple configuration values
   */
  async getConfigs(keys = []) {
    if (keys.length === 0) {
      // Get all configs
      const sql = 'SELECT * FROM system_config ORDER BY key ASC';
      const configs = await tadaDb.system.select('system_config', sql);
      
      return configs.reduce((acc, config) => {
        try {
          acc[config.key] = JSON.parse(config.value);
        } catch {
          acc[config.key] = config.value;
        }
        return acc;
      }, {});
    }
    
    const placeholders = keys.map((_, i) => `@key${i}`).join(', ');
    const params = {};
    keys.forEach((key, i) => {
      params[`key${i}`] = key;
    });
    
    const sql = `SELECT * FROM system_config WHERE key IN (${placeholders})`;
    const configs = await tadaDb.system.select('system_config', sql, params);
    
    return configs.reduce((acc, config) => {
      try {
        acc[config.key] = JSON.parse(config.value);
      } catch {
        acc[config.key] = config.value;
      }
      return acc;
    }, {});
  },

  /**
   * Set configuration value
   */
  async setConfig(key, value, updatedByUserId = null) {
    if (!key?.trim()) {
      throw new Error('Configuration key is required');
    }
    
    const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
    const now = new Date().toISOString();
    
    return tadaDb.system.transaction(async () => {
      // Check if config already exists
      const existing = await this.getConfig(key);
      
      if (existing) {
        // Update existing config
        const result = await tadaDb.system.update('system_config', {
          value: stringValue,
          updated_by_user_id: updatedByUserId,
          updated_at: now
        }, { key });
        
        if (result.changes === 0) {
          throw new Error('Failed to update configuration');
        }
      } else {
        // Create new config
        await tadaDb.system.insert('system_config', {
          key: key.trim(),
          value: stringValue,
          created_by_user_id: updatedByUserId,
          updated_by_user_id: updatedByUserId,
          created_at: now,
          updated_at: now
        });
      }
      
      return this.getConfig(key);
    });
  },

  /**
   * Set multiple configuration values
   */
  async setConfigs(configs, updatedByUserId = null) {
    return tadaDb.system.transaction(async () => {
      const results = [];
      
      for (const [key, value] of Object.entries(configs)) {
        const result = await this.setConfig(key, value, updatedByUserId);
        results.push(result);
      }
      
      return results;
    });
  },

  /**
   * Delete configuration
   */
  async deleteConfig(key, deletedByUserId = null) {
    const config = await this.getConfig(key);
    if (!config) {
      throw new Error('Configuration not found');
    }
    
    const result = await tadaDb.system.delete('system_config', { key });
    
    return {
      deleted: result.changes > 0,
      deletedConfig: config
    };
  },

  /**
   * Get configuration categories (by key prefix)
   */
  async getConfigsByCategory(category) {
    const sql = 'SELECT * FROM system_config WHERE key LIKE @pattern ORDER BY key ASC';
    const configs = await tadaDb.system.select('system_config', sql, { 
      pattern: `${category}.%` 
    });
    
    return configs.reduce((acc, config) => {
      const subKey = config.key.replace(`${category}.`, '');
      try {
        acc[subKey] = JSON.parse(config.value);
      } catch {
        acc[subKey] = config.value;
      }
      return acc;
    }, {});
  },

  /**
   * Get default system configurations
   */
  getDefaultConfigs() {
    return {
      // App settings
      'app.name': 'TADA',
      'app.version': '2.0.0',
      'app.maintenance_mode': false,
      
      // User settings
      'users.registration_enabled': true,
      'users.email_verification_required': false,
      'users.max_projects_per_user': 100,
      'users.max_tasks_per_project': 1000,
      
      // Organization settings
      'orgs.creation_enabled': true,
      'orgs.max_members_per_org': 100,
      'orgs.max_teams_per_org': 10,
      
      // Task settings
      'tasks.max_hierarchy_depth': 5,
      'tasks.max_attachments_per_task': 10,
      'tasks.allowed_statuses': ['not_started', 'in_progress', 'blocked', 'completed', 'cancelled'],
      'tasks.allowed_priorities': ['low', 'medium', 'high', 'urgent'],
      
      // File settings
      'files.max_file_size_mb': 10,
      'files.allowed_mime_types': [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf',
        'text/plain', 'text/csv',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ],
      'files.storage_path': './uploads',
      
      // Notification settings
      'notifications.email_enabled': true,
      'notifications.push_enabled': false,
      'notifications.retention_days': 90,
      
      // Time tracking settings
      'time.max_session_hours': 24,
      'time.auto_stop_idle_minutes': 60,
      'time.default_hourly_rate': 0,
      
      // Analytics settings
      'analytics.enabled': true,
      'analytics.retention_days': 365,
      
      // API settings
      'api.rate_limit_requests_per_minute': 100,
      'api.max_request_size_mb': 10,
      'api.cors_origins': ['*'],
      
      // Security settings
      'security.password_min_length': 8,
      'security.session_timeout_minutes': 1440, // 24 hours
      'security.max_failed_login_attempts': 5,
      'security.lockout_duration_minutes': 15
    };
  },

  /**
   * Initialize system with default configurations
   */
  async initializeDefaults(createdByUserId = null) {
    const defaults = this.getDefaultConfigs();
    const existingConfigs = await this.getConfigs();
    
    return tadaDb.system.transaction(async () => {
      const created = [];
      
      for (const [key, value] of Object.entries(defaults)) {
        if (!(key in existingConfigs)) {
          await this.setConfig(key, value, createdByUserId);
          created.push(key);
        }
      }
      
      return {
        initialized: created.length,
        createdConfigs: created
      };
    });
  },

  /**
   * Validate configuration value
   */
  validateConfig(key, value) {
    const validators = {
      'users.max_projects_per_user': (val) => Number.isInteger(val) && val > 0 && val <= 1000,
      'users.max_tasks_per_project': (val) => Number.isInteger(val) && val > 0 && val <= 10000,
      'orgs.max_members_per_org': (val) => Number.isInteger(val) && val > 0 && val <= 1000,
      'tasks.max_hierarchy_depth': (val) => Number.isInteger(val) && val > 0 && val <= 10,
      'files.max_file_size_mb': (val) => Number.isInteger(val) && val > 0 && val <= 100,
      'time.max_session_hours': (val) => Number.isInteger(val) && val > 0 && val <= 168, // 1 week
      'api.rate_limit_requests_per_minute': (val) => Number.isInteger(val) && val > 0,
      'security.password_min_length': (val) => Number.isInteger(val) && val >= 4 && val <= 128
    };
    
    const validator = validators[key];
    if (validator) {
      return validator(value);
    }
    
    // Default validation - just check it's not null/undefined
    return value !== null && value !== undefined;
  },

  /**
   * Get configuration with validation
   */
  async getValidatedConfig(key) {
    const config = await this.getConfig(key);
    
    if (!config) {
      return null;
    }
    
    const isValid = this.validateConfig(key, config.parsed_value);
    
    return {
      ...config,
      is_valid: isValid
    };
  },

  /**
   * Get system health configuration summary
   */
  async getSystemHealth() {
    const criticalConfigs = [
      'app.maintenance_mode',
      'users.registration_enabled',
      'files.max_file_size_mb',
      'api.rate_limit_requests_per_minute',
      'security.password_min_length'
    ];
    
    const configs = await this.getConfigs(criticalConfigs);
    const health = {
      status: 'healthy',
      issues: [],
      configs
    };
    
    // Check for potential issues
    if (configs['app.maintenance_mode']) {
      health.status = 'maintenance';
      health.issues.push('Application is in maintenance mode');
    }
    
    if (!configs['users.registration_enabled']) {
      health.issues.push('User registration is disabled');
    }
    
    if (configs['files.max_file_size_mb'] > 50) {
      health.issues.push('Large file size limit may cause performance issues');
    }
    
    if (configs['api.rate_limit_requests_per_minute'] > 1000) {
      health.issues.push('High API rate limit may cause resource issues');
    }
    
    if (health.issues.length > 0 && health.status !== 'maintenance') {
      health.status = 'warning';
    }
    
    return health;
  }
};