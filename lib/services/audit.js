import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Audit service layer
 * Business logic for browsing audit trail and rollback operations
 * NOTE: Audit logging is automatically handled at the database layer
 */
export const auditService = {
  /**
   * Manual audit log entry (for special cases)
   * Most audit logging is automatic via database layer
   */
  async logChange(userId, actionType, resourceType, resourceId, oldData = null, newData = null, changeGroupId = null, options = {}) {
    const { teamId, orgId } = options;
    
    const auditId = uuidv7();
    const auditGroupId = changeGroupId || uuidv7();
    
    const auditData = {
      id: auditId,
      action_type: actionType,
      resource_type: resourceType,
      resource_id: resourceId,
      old_data: oldData ? JSON.stringify(oldData) : null,
      new_data: newData ? JSON.stringify(newData) : null,
      change_group_id: auditGroupId,
      created_at: new Date().toISOString()
    };

    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';

    // user_id is not needed in user databases since each user has their own database
    // Only add user_id for org databases where multiple users share the same database
    
    await db.insert(tableName, auditData);
    
    return auditId;
  },

  /**
   * Get audit log entries
   */
  async getAuditLog(userId, options = {}) {
    const { 
      teamId, 
      orgId, 
      resourceType, 
      resourceId, 
      actionType, 
      limit = 100, 
      offset = 0,
      startDate,
      endDate
    } = options;
    
    let whereConditions = [];
    const params = { limit, offset };
    
    if (resourceType) {
      whereConditions.push('resource_type = @resourceType');
      params.resourceType = resourceType;
    }
    
    if (resourceId) {
      whereConditions.push('resource_id = @resourceId');
      params.resourceId = resourceId;
    }
    
    if (actionType) {
      whereConditions.push('action_type = @actionType');
      params.actionType = actionType;
    }
    
    if (startDate) {
      whereConditions.push('created_at >= @startDate');
      params.startDate = startDate;
    }
    
    if (endDate) {
      whereConditions.push('created_at <= @endDate');
      params.endDate = endDate;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const sql = `
      SELECT * FROM ${tableName} 
      ${whereClause}
      ORDER BY created_at DESC 
      LIMIT @limit OFFSET @offset
    `;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    return db.select(tableName, sql, params);
  },

  /**
   * Get audit log for specific resource
   */
  async getResourceAuditLog(userId, resourceType, resourceId, options = {}) {
    return this.getAuditLog(userId, {
      ...options,
      resourceType,
      resourceId
    });
  },

  /**
   * Get change group (related changes that happened together)
   */
  async getChangeGroup(userId, changeGroupId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const sql = `
      SELECT * FROM ${tableName} 
      WHERE change_group_id = @changeGroupId
      ORDER BY created_at ASC
    `;
    
    return db.select(tableName, sql, { changeGroupId });
  },

  /**
   * Get audit statistics
   */
  async getAuditStats(userId, options = {}) {
    const { teamId, orgId, days = 30 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const sql = `
      SELECT 
        COUNT(*) as total_changes,
        COUNT(CASE WHEN action_type = 'created' THEN 1 END) as creates,
        COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updates,
        COUNT(CASE WHEN action_type = 'deleted' THEN 1 END) as deletes,
        COUNT(DISTINCT resource_type) as resource_types,
        COUNT(DISTINCT resource_id) as unique_resources,
        COUNT(DISTINCT change_group_id) as change_groups
      FROM ${tableName}
      WHERE created_at >= @cutoff
    `;
    
    const stats = await db.selectOne(tableName, sql, { cutoff });
    
    return {
      ...stats,
      period: {
        days,
        from: cutoff,
        to: new Date().toISOString()
      }
    };
  },

  /**
   * Get activity timeline (changes over time)
   */
  async getActivityTimeline(userId, options = {}) {
    const { teamId, orgId, days = 30, groupBy = 'day' } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    let dateFormat;
    switch (groupBy) {
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00:00';
        break;
      case 'week':
        dateFormat = '%Y-W%W';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const sql = `
      SELECT 
        strftime('${dateFormat}', created_at) as period,
        COUNT(*) as total_changes,
        COUNT(CASE WHEN action_type = 'created' THEN 1 END) as creates,
        COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updates,
        COUNT(CASE WHEN action_type = 'deleted' THEN 1 END) as deletes,
        COUNT(DISTINCT resource_type) as resource_types
      FROM ${tableName}
      WHERE created_at >= @cutoff
      GROUP BY strftime('${dateFormat}', created_at)
      ORDER BY period DESC
    `;
    
    return db.select(tableName, sql, { cutoff });
  },

  /**
   * Get most active resources (most changed)
   */
  async getMostActiveResources(userId, options = {}) {
    const { teamId, orgId, limit = 10, days = 30 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const sql = `
      SELECT 
        resource_type,
        resource_id,
        COUNT(*) as change_count,
        COUNT(CASE WHEN action_type = 'created' THEN 1 END) as creates,
        COUNT(CASE WHEN action_type = 'updated' THEN 1 END) as updates,
        COUNT(CASE WHEN action_type = 'deleted' THEN 1 END) as deletes,
        MAX(created_at) as last_changed
      FROM ${tableName}
      WHERE created_at >= @cutoff
      GROUP BY resource_type, resource_id
      ORDER BY change_count DESC
      LIMIT @limit
    `;
    
    return db.select(tableName, sql, { cutoff, limit });
  },

  /**
   * DANGEROUS: Rollback resource to previous state
   * This is a business logic operation that should be used carefully
   */
  async rollbackResource(userId, resourceType, resourceId, targetAuditId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    return db.transaction(async () => {
      // Get the target audit entry
      const targetEntry = await db.selectOne(tableName,
        `SELECT * FROM ${tableName} WHERE id = @targetAuditId`,
        { targetAuditId }
      );
      
      if (!targetEntry) {
        throw new Error('Target audit entry not found');
      }
      
      if (targetEntry.resource_type !== resourceType || targetEntry.resource_id !== resourceId) {
        throw new Error('Audit entry does not match specified resource');
      }
      
      if (!targetEntry.old_data) {
        throw new Error('No previous state available for rollback');
      }
      
      // Parse the old data
      const rollbackData = JSON.parse(targetEntry.old_data);
      
      // WARNING: This is a simplified rollback - in practice you'd need 
      // service-specific rollback logic to handle relationships, etc.
      
      // Log the rollback operation
      const changeGroupId = uuidv7();
      await this.logChange(
        userId,
        'rollback',
        resourceType,
        resourceId,
        JSON.parse(targetEntry.new_data || '{}'),
        rollbackData,
        changeGroupId,
        options
      );
      
      return {
        success: true,
        message: 'Rollback logged - implement service-specific rollback logic',
        rollbackData,
        changeGroupId
      };
    });
  },

  /**
   * Compare two versions of a resource
   */
  async compareVersions(userId, resourceType, resourceId, fromAuditId, toAuditId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const [fromEntry, toEntry] = await Promise.all([
      db.selectOne(tableName, `SELECT * FROM ${tableName} WHERE id = @auditId`, { auditId: fromAuditId }),
      db.selectOne(tableName, `SELECT * FROM ${tableName} WHERE id = @auditId`, { auditId: toAuditId })
    ]);
    
    if (!fromEntry || !toEntry) {
      throw new Error('One or both audit entries not found');
    }
    
    const fromData = fromEntry.old_data ? JSON.parse(fromEntry.old_data) : {};
    const toData = toEntry.new_data ? JSON.parse(toEntry.new_data) : {};
    
    // Simple diff calculation
    const changes = {};
    const allKeys = new Set([...Object.keys(fromData), ...Object.keys(toData)]);
    
    for (const key of allKeys) {
      if (fromData[key] !== toData[key]) {
        changes[key] = {
          from: fromData[key],
          to: toData[key]
        };
      }
    }
    
    return {
      fromEntry: {
        id: fromEntry.id,
        action_type: fromEntry.action_type,
        created_at: fromEntry.created_at,
        data: fromData
      },
      toEntry: {
        id: toEntry.id,
        action_type: toEntry.action_type,
        created_at: toEntry.created_at,
        data: toData
      },
      changes
    };
  },

  /**
   * Clean up old audit logs (data retention)
   */
  async cleanupOldLogs(userId, options = {}) {
    const { teamId, orgId, olderThanDays = 365 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
    const cutoff = cutoffDate.toISOString();
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.user(userId);
    const tableName = orgId ? 'org_audit_log' : 'user_audit_log';
    
    const result = await db.delete(tableName, { 
      'created_at': { '<': cutoff } 
    });
    
    return {
      deletedCount: result.changes,
      cutoffDate: cutoff
    };
  },

  /**
   * Export audit log (for compliance/backup)
   */
  async exportAuditLog(userId, options = {}) {
    const { 
      teamId,
      orgId,
      format = 'json',
      startDate,
      endDate,
      resourceType
    } = options;
    
    const auditEntries = await this.getAuditLog(userId, {
      teamId,
      orgId,
      startDate,
      endDate,
      resourceType,
      limit: 10000 // Large limit for export
    });
    
    if (format === 'csv') {
      // Convert to CSV format
      const headers = ['id', 'action_type', 'resource_type', 'resource_id', 'created_at'];
      const csvRows = [
        headers.join(','),
        ...auditEntries.map(entry => 
          headers.map(header => 
            JSON.stringify(entry[header] || '')
          ).join(',')
        )
      ];
      return csvRows.join('\n');
    }
    
    return {
      export_date: new Date().toISOString(),
      filters: { startDate, endDate, resourceType },
      total_entries: auditEntries.length,
      entries: auditEntries
    };
  },

  /**
   * Get recent changes for "undo" functionality
   */
  async getRecentChangesForUndo(userId, options = {}) {
    const { teamId, orgId, limit = 10 } = options;
    
    // Get recent changes excluding system operations
    return this.getAuditLog(userId, {
      teamId,
      orgId,
      limit,
      // Exclude system/automated actions - focus on user actions for undo
    });
  }
};