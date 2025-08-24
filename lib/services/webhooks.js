import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Webhooks service layer
 * Business logic for incoming and outgoing webhooks
 */
export const webhookService = {
  /**
   * Get user webhooks
   */
  async getUserWebhooks(userId, options = {}) {
    const { type, isActive } = options;
    
    const queryObj = {
      orderBy: { created_at: 'desc' }
    };
    
    const whereClause = {};
    if (type) {
      whereClause.webhook_type = type;
    }
    if (isActive !== undefined) {
      whereClause.is_active = isActive ? 1 : 0;
    }
    
    if (Object.keys(whereClause).length > 0) {
      queryObj.where = whereClause;
    }
    
    return tadaDb.user(userId).select('user_webhooks', queryObj);
  },

  /**
   * Create webhook
   */
  async createWebhook(userId, webhookData) {
    const {
      name,
      webhook_type,
      url = null,
      events = '[]',
      config = '{}',
      is_active = true
    } = webhookData;
    
    if (!name?.trim()) {
      throw new Error('Webhook name is required');
    }
    
    if (!['incoming', 'outgoing'].includes(webhook_type)) {
      throw new Error('Webhook type must be incoming or outgoing');
    }
    
    if (webhook_type === 'outgoing' && !url?.trim()) {
      throw new Error('URL is required for outgoing webhooks');
    }
    
    const webhookId = uuidv7();
    const secretKey = webhook_type === 'incoming' ? uuidv7() : null;
    
    return tadaDb.user(userId).transaction(async () => {
      await tadaDb.user(userId).insert('user_webhooks', {
        id: webhookId,
        name: name.trim(),
        webhook_type,
        url: url?.trim() || null,
        events: typeof events === 'string' ? events : JSON.stringify(events),
        config: typeof config === 'string' ? config : JSON.stringify(config),
        is_active: is_active ? 1 : 0,
        secret_key: secretKey,
        created_at: new Date().toISOString()
      });
      
      return this.getWebhook(userId, webhookId);
    });
  },

  /**
   * Get single webhook
   */
  async getWebhook(userId, webhookId) {
    return tadaDb.user(userId).selectOne('user_webhooks', { where: { id: webhookId } });
  },

  /**
   * Update webhook
   */
  async updateWebhook(userId, webhookId, updates) {
    const webhook = await this.getWebhook(userId, webhookId);
    if (!webhook) {
      throw new Error('Webhook not found');
    }
    
    const allowedFields = ['name', 'url', 'events', 'config', 'is_active'];
    const updateData = {};
    
    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field)) {
        if (field === 'events' || field === 'config') {
          updateData[field] = typeof updates[field] === 'string' 
            ? updates[field] 
            : JSON.stringify(updates[field]);
        } else if (field === 'is_active') {
          updateData[field] = updates[field] ? 1 : 0;
        } else {
          updateData[field] = updates[field];
        }
      }
    });
    
    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    const result = await tadaDb.user(userId).update('user_webhooks', updateData, { id: webhookId });
    
    if (result.changes === 0) {
      throw new Error('Webhook not found or no changes made');
    }
    
    return this.getWebhook(userId, webhookId);
  },

  /**
   * Delete webhook
   */
  async deleteWebhook(userId, webhookId) {
    const result = await tadaDb.user(userId).delete('user_webhooks', { id: webhookId });
    
    return {
      deleted: result.changes > 0
    };
  },

  /**
   * Log webhook activity
   */
  async logWebhookActivity(userId, webhookId, logData) {
    const {
      direction,
      event_type,
      request_method = null,
      request_url = null,
      request_headers = '{}',
      request_body = null,
      response_status = null,
      response_headers = '{}',
      response_body = null,
      error_message = null,
      duration_ms = 0
    } = logData;
    
    const logId = uuidv7();
    
    await tadaDb.user(userId).insert('user_webhook_logs', {
      id: logId,
      webhook_id: webhookId,
      direction,
      event_type,
      request_method,
      request_url,
      request_headers: typeof request_headers === 'string' ? request_headers : JSON.stringify(request_headers),
      request_body,
      response_status,
      response_headers: typeof response_headers === 'string' ? response_headers : JSON.stringify(response_headers),
      response_body,
      error_message,
      duration_ms,
      created_at: new Date().toISOString()
    });
    
    // Update webhook last triggered time
    await tadaDb.user(userId).update('user_webhooks', 
      { last_triggered: new Date().toISOString() },
      { id: webhookId }
    );
    
    return logId;
  },

  /**
   * Get webhook logs
   */
  async getWebhookLogs(userId, webhookId, options = {}) {
    const { limit = 50, direction } = options;
    
    const queryObj = {
      where: { webhook_id: webhookId },
      orderBy: { created_at: 'desc' },
      limit
    };
    
    if (direction) {
      queryObj.where.direction = direction;
    }
    
    return tadaDb.user(userId).select('user_webhook_logs', queryObj);
  },

  /**
   * Trigger outgoing webhook for event
   */
  async triggerOutgoingWebhooks(userId, eventType, eventData) {
    // Get active outgoing webhooks that listen to this event
    const webhooks = await tadaDb.user(userId).select('user_webhooks', `
      SELECT * FROM user_webhooks 
      WHERE webhook_type = 'outgoing' 
        AND is_active = 1 
        AND (events LIKE '%"' || @eventType || '"%' OR events = '[]')
    `, { eventType });
    
    const results = [];
    
    for (const webhook of webhooks) {
      const startTime = Date.now();
      
      try {
        const config = JSON.parse(webhook.config || '{}');
        const headers = {
          'Content-Type': 'application/json',
          'User-Agent': 'TADA-Webhooks/1.0',
          ...config.headers || {}
        };
        
        const payload = {
          event: eventType,
          timestamp: new Date().toISOString(),
          data: eventData
        };
        
        const response = await fetch(webhook.url, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        
        const duration = Date.now() - startTime;
        const responseBody = await response.text();
        
        await this.logWebhookActivity(userId, webhook.id, {
          direction: 'outgoing',
          event_type: eventType,
          request_method: 'POST',
          request_url: webhook.url,
          request_headers: headers,
          request_body: JSON.stringify(payload),
          response_status: response.status,
          response_headers: Object.fromEntries(response.headers.entries()),
          response_body: responseBody,
          duration_ms: duration
        });
        
        results.push({
          webhookId: webhook.id,
          success: response.ok,
          status: response.status
        });
        
      } catch (error) {
        const duration = Date.now() - startTime;
        
        await this.logWebhookActivity(userId, webhook.id, {
          direction: 'outgoing',
          event_type: eventType,
          request_method: 'POST',
          request_url: webhook.url,
          error_message: error.message,
          duration_ms: duration
        });
        
        results.push({
          webhookId: webhook.id,
          success: false,
          error: error.message
        });
      }
    }
    
    return results;
  }
};