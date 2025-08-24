import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';
import { userResolver } from './user-resolver.js';

/**
 * Support system service layer
 * Business logic for support tickets, replies, and attachments
 */
export const supportService = {
  /**
   * Create support ticket
   */
  async createTicket(userId, ticketData) {
    const {
      subject,
      description,
      priority = 'medium',
      category = 'general'
    } = ticketData;
    
    if (!subject?.trim() || !description?.trim()) {
      throw new Error('Subject and description are required');
    }
    
    const ticketId = uuidv7();
    
    await tadaDb.system.insert('support_tickets', {
      id: ticketId,
      user_id: userId,
      subject: subject.trim(),
      description: description.trim(),
      status: 'open',
      priority,
      category,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    
    return this.getTicket(ticketId);
  },

  /**
   * Get support ticket
   */
  async getTicket(ticketId) {
    const sql = 'SELECT * FROM support_tickets WHERE id = @ticketId';
    const ticket = await tadaDb.system.selectOne('support_tickets', sql, { ticketId });
    
    if (!ticket) return null;
    
    // Enrich with user info from system database
    const [enrichedTicket] = await userResolver.enrichWithUserInfo([ticket]);
    return enrichedTicket;
  },

  /**
   * Add reply to ticket
   */
  async addReply(ticketId, userId, content, isStaff = false) {
    if (!content?.trim()) {
      throw new Error('Reply content is required');
    }
    
    const replyId = uuidv7();
    
    return tadaDb.system.transaction(async () => {
      await tadaDb.system.insert('support_replies', {
        id: replyId,
        ticket_id: ticketId,
        user_id: userId,
        content: content.trim(),
        is_staff: isStaff ? 1 : 0,
        created_at: new Date().toISOString()
      });
      
      // Update ticket timestamp
      await tadaDb.system.update('support_tickets', {
        updated_at: new Date().toISOString()
      }, { id: ticketId });
      
      return this.getReply(replyId);
    });
  },

  /**
   * Get ticket replies
   */
  async getTicketReplies(ticketId) {
    const sql = `
      SELECT * FROM support_replies 
      WHERE ticket_id = @ticketId
      ORDER BY created_at ASC
    `;
    
    const replies = await tadaDb.system.select('support_replies', sql, { ticketId });
    
    // Enrich with user info from system database
    return userResolver.enrichWithUserInfo(replies);
  },

  /**
   * Get single reply
   */
  async getReply(replyId) {
    const sql = 'SELECT * FROM support_replies WHERE id = @replyId';
    const reply = await tadaDb.system.selectOne('support_replies', sql, { replyId });
    
    if (!reply) return null;
    
    // Enrich with user info from system database
    const [enrichedReply] = await userResolver.enrichWithUserInfo([reply]);
    return enrichedReply;
  },

  /**
   * Update ticket status
   */
  async updateTicketStatus(ticketId, status, updatedByUserId) {
    const validStatuses = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];
    
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
    
    const result = await tadaDb.system.update('support_tickets', {
      status,
      updated_at: new Date().toISOString()
    }, { id: ticketId });
    
    if (result.changes === 0) {
      throw new Error('Support ticket not found');
    }
    
    return this.getTicket(ticketId);
  },

  /**
   * Get user tickets
   */
  async getUserTickets(userId, options = {}) {
    const { status, limit = 50 } = options;
    
    let whereConditions = ['user_id = @userId'];
    const params = { userId, limit };
    
    if (status) {
      whereConditions.push('status = @status');
      params.status = status;
    }
    
    const sql = `
      SELECT * FROM support_tickets
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY updated_at DESC
      LIMIT @limit
    `;
    
    return tadaDb.system.select('support_tickets', sql, params);
  },

  /**
   * Get all tickets (staff view)
   */
  async getAllTickets(options = {}) {
    const { status, priority, category, limit = 100 } = options;
    
    let whereConditions = [];
    const params = { limit };
    
    if (status) {
      whereConditions.push('status = @status');
      params.status = status;
    }
    
    if (priority) {
      whereConditions.push('priority = @priority');
      params.priority = priority;
    }
    
    if (category) {
      whereConditions.push('category = @category');
      params.category = category;
    }
    
    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    const sql = `
      SELECT * FROM support_tickets
      ${whereClause}
      ORDER BY 
        CASE WHEN status = 'open' THEN 1 ELSE 2 END,
        CASE priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        updated_at DESC
      LIMIT @limit
    `;
    
    const tickets = await tadaDb.system.select('support_tickets', sql, params);
    
    // Enrich with user info from system database
    return userResolver.enrichWithUserInfo(tickets);
  },

  /**
   * Add attachment to ticket
   */
  async addAttachment(ticketId, userId, attachmentData) {
    const {
      original_filename,
      file_size,
      mime_type,
      file_path
    } = attachmentData;
    
    if (!original_filename || !file_size || !mime_type || !file_path) {
      throw new Error('All attachment fields are required');
    }
    
    const attachmentId = uuidv7();
    
    await tadaDb.system.insert('support_attachments', {
      id: attachmentId,
      ticket_id: ticketId,
      uploaded_by_user_id: userId,
      original_filename,
      file_size,
      mime_type,
      file_path,
      uploaded_at: new Date().toISOString()
    });
    
    return this.getAttachment(attachmentId);
  },

  /**
   * Get attachment
   */
  async getAttachment(attachmentId) {
    return tadaDb.system.selectOne('support_attachments', 
      'SELECT * FROM support_attachments WHERE id = @attachmentId',
      { attachmentId }
    );
  },

  /**
   * Get ticket attachments
   */
  async getTicketAttachments(ticketId) {
    const sql = `
      SELECT * FROM support_attachments
      WHERE ticket_id = @ticketId
      ORDER BY uploaded_at ASC
    `;
    
    const attachments = await tadaDb.system.select('support_attachments', sql, { ticketId });
    
    // Enrich with user info from system database
    return userResolver.enrichWithMultipleUserInfo(attachments, {
      uploaded_by_user_id: { name: 'uploaded_by_name' }
    });
  },

  /**
   * Get support statistics
   */
  async getSupportStats(options = {}) {
    const { days = 30 } = options;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoff = cutoffDate.toISOString();
    
    const stats = await tadaDb.system.selectOne('support_tickets', `
      SELECT 
        COUNT(*) as total_tickets,
        COUNT(CASE WHEN status = 'open' THEN 1 END) as open_tickets,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tickets,
        COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_tickets,
        COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_tickets,
        COUNT(CASE WHEN priority = 'urgent' THEN 1 END) as urgent_tickets,
        COUNT(CASE WHEN created_at >= @cutoff THEN 1 END) as recent_tickets,
        AVG(
          CASE WHEN status IN ('resolved', 'closed') AND created_at >= @cutoff
          THEN julianday(updated_at) - julianday(created_at)
          ELSE NULL END
        ) as avg_resolution_days
      FROM support_tickets
    `, { cutoff });
    
    return {
      ...stats,
      period: {
        days,
        from: cutoff,
        to: new Date().toISOString()
      }
    };
  }
};