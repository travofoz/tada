import { tadaDb } from '../database/tada-db.js';

/**
 * Support Service
 * Handles support tickets and help requests
 * @module SupportService
 */
export const supportService = {
  /**
   * Get support tickets
   * @param {Object} [options] - Query options
   * @param {string} [options.status] - Filter by status
   * @param {number} [options.limit=50] - Max results to return
   * @returns {Promise<Array>} Array of support tickets
   */
  async getSupportTickets(options = {}) {
    const { status, limit = 50 } = options;
    const db = tadaDb.system;

    const where = {};
    if (status) where.status = status;

    return db.select('support_tickets', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
  },

  /**
   * Create support ticket
   * @param {string} userId - User ID
   * @param {Object} ticketData - Ticket data
   * @param {string} ticketData.subject - Ticket subject
   * @param {string} ticketData.content - Ticket content
   * @param {string} [ticketData.priority='medium'] - Ticket priority
   * @returns {Promise<Object>} Created support ticket
   */
  async createSupportTicket(userId, ticketData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.system;
    
    const ticket = {
      id: uuidv7(),
      user_id: userId,
      subject: ticketData.subject,
      content: ticketData.content,
      priority: ticketData.priority || 'medium',
      status: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    db.insert('support_tickets', ticket);
    return ticket;
  },

  /**
   * Add reply to support ticket
   * @param {string} ticketId - Ticket ID
   * @param {string} userId - User ID (can be admin or ticket creator)
   * @param {Object} replyData - Reply data
   * @param {string} replyData.content - Reply content
   * @param {boolean} [replyData.is_admin=false] - Admin reply flag
   * @returns {Promise<Object>} Created reply
   */
  async addReply(ticketId, userId, replyData) {
    const { uuidv7 } = require('uuidv7');
    const db = tadaDb.system;
    
    const reply = {
      id: uuidv7(),
      ticket_id: ticketId,
      user_id: userId,
      content: replyData.content,
      is_admin: replyData.is_admin || false,
      created_at: new Date().toISOString()
    };

    db.insert('support_replies', reply);
    
    // Update ticket timestamp
    db.update('support_tickets', 
      { updated_at: new Date().toISOString() }, 
      { id: ticketId }
    );

    return reply;
  }
};