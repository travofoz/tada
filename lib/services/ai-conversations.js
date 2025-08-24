import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * AI Conversations service layer
 * Business logic for AI assistant conversation persistence
 */

export const aiConversationService = {
  /**
   * Get conversations for user
   */
  async getConversations(userId, options = {}) {
    const { status, orderBy = 'updated_at', direction = 'desc', limit } = options;
    const params = {};

    let sql = 'SELECT id, name, tool_count, token_usage, status, last_message_at, created_at, updated_at FROM ai_conversations WHERE 1=1';
    
    if (status) {
      sql += ' AND status = @status';
      params.status = status;
    }

    sql += ` ORDER BY ${orderBy} ${direction.toUpperCase()}`;
    
    if (limit) {
      sql += ' LIMIT @limit';
      params.limit = limit;
    }

    const db = tadaDb.user(userId);
    return db.queryAll(sql, params);
  },

  /**
   * Get single conversation with full data
   */
  async getConversation(userId, conversationId) {
    const db = tadaDb.user(userId);
    const conversation = db.queryOne(
      'SELECT * FROM ai_conversations WHERE id = @id',
      { id: conversationId }
    );

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Parse JSON data
    if (conversation.conversation_data) {
      conversation.conversation_data = JSON.parse(conversation.conversation_data);
    }
    if (conversation.token_usage) {
      conversation.token_usage = JSON.parse(conversation.token_usage);
    }

    return conversation;
  },

  /**
   * Create new conversation
   */
  async createConversation(userId, conversationData) {
    const { name, conversation_history, tool_count, token_usage } = conversationData;
    
    const id = uuidv7();
    const now = new Date().toISOString();
    
    // Extract last message timestamp
    let lastMessageAt = null;
    if (conversation_history && conversation_history.length > 0) {
      lastMessageAt = now; // Use current time as approximation
    }

    const db = tadaDb.user(userId);
    
    const result = db.transaction(() => {
      db.queryRun(
        `INSERT INTO ai_conversations (
          id, name, conversation_data, tool_count, token_usage,
          status, last_message_at, created_at, updated_at
        ) VALUES (
          @id, @name, @conversation_data, @tool_count, @token_usage,
          'active', @last_message_at, @created_at, @updated_at
        )`,
        {
          id,
          name: name || `Conversation ${new Date().toLocaleDateString()}`,
          conversation_data: JSON.stringify(conversation_history || []),
          tool_count: tool_count || 0,
          token_usage: JSON.stringify(token_usage || {}),
          last_message_at: lastMessageAt,
          created_at: now,
          updated_at: now
        }
      );

      return this.getConversation(userId, id);
    });

    return result;
  },

  /**
   * Update existing conversation
   */
  async updateConversation(userId, conversationId, updates) {
    const { name, conversation_history, tool_count, token_usage, status } = updates;
    
    const db = tadaDb.user(userId);
    
    // Check if conversation exists
    const existing = db.queryOne(
      'SELECT id FROM ai_conversations WHERE id = @id',
      { id: conversationId }
    );
    
    if (!existing) {
      throw new Error('Conversation not found');
    }

    const now = new Date().toISOString();
    const params = {
      id: conversationId,
      updated_at: now
    };

    let sql = 'UPDATE ai_conversations SET updated_at = @updated_at';
    
    if (name !== undefined) {
      sql += ', name = @name';
      params.name = name;
    }
    
    if (conversation_history !== undefined) {
      sql += ', conversation_data = @conversation_data, last_message_at = @last_message_at';
      params.conversation_data = JSON.stringify(conversation_history);
      params.last_message_at = now;
    }
    
    if (tool_count !== undefined) {
      sql += ', tool_count = @tool_count';
      params.tool_count = tool_count;
    }
    
    if (token_usage !== undefined) {
      sql += ', token_usage = @token_usage';
      params.token_usage = JSON.stringify(token_usage);
    }
    
    if (status !== undefined) {
      sql += ', status = @status';
      params.status = status;
    }

    sql += ' WHERE id = @id';

    const result = db.transaction(() => {
      db.queryRun(sql, params);
      return this.getConversation(userId, conversationId);
    });

    return result;
  },

  /**
   * Delete conversation
   */
  async deleteConversation(userId, conversationId) {
    const db = tadaDb.user(userId);
    
    const result = db.queryRun(
      'DELETE FROM ai_conversations WHERE id = @id',
      { id: conversationId }
    );

    return { deleted: result.changes > 0 };
  },

  /**
   * Archive conversation (soft delete)
   */
  async archiveConversation(userId, conversationId) {
    return this.updateConversation(userId, conversationId, { 
      status: 'archived' 
    });
  },

  /**
   * Get conversation statistics
   */
  async getConversationStats(userId) {
    const db = tadaDb.user(userId);
    
    const stats = db.queryOne(`
      SELECT 
        COUNT(*) as total_conversations,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_conversations,
        COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived_conversations,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_conversations,
        AVG(tool_count) as avg_tools_per_conversation,
        MAX(created_at) as latest_conversation
      FROM ai_conversations
    `);

    // Calculate total token usage across all conversations
    const tokenStats = db.queryAll(`
      SELECT token_usage 
      FROM ai_conversations 
      WHERE token_usage IS NOT NULL AND token_usage != '{}'
    `);

    let totalTokens = 0;
    let totalCost = 0;

    tokenStats.forEach(row => {
      try {
        const usage = JSON.parse(row.token_usage);
        if (usage.total) {
          totalTokens += usage.total;
          totalCost += usage.total * 0.000002; // Rough cost estimate
        }
      } catch (e) {
        // Skip invalid JSON
      }
    });

    return {
      ...stats,
      total_tokens_used: totalTokens,
      estimated_total_cost: totalCost.toFixed(6)
    };
  }
};