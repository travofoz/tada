import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';
import { userResolver } from './user-resolver.js';

/**
 * Chat service layer
 * Business logic for chat channels and messages in teams and organizations
 */
export const chatService = {
  /**
   * Get chat channels
   */
  async getChannels(userId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!teamId && !orgId) {
      throw new Error('Team ID or Organization ID is required for chat channels');
    }
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    const tableName = orgId ? 'org_chat_channels' : 'chat_channels';
    
    const channels = await db.select(tableName, {
      orderBy: { name: 'asc' }
    });
    
    // Enrich with creator names
    return userResolver.enrichWithMultipleUserInfo(channels, {
      created_by_user_id: { name: 'creator_name' }
    });
  },

  /**
   * Create chat channel
   */
  async createChannel(userId, channelData, options = {}) {
    const { teamId, orgId } = options;
    const {
      name,
      description = '',
      is_private = false,
      is_default = false
    } = channelData;
    
    if (!teamId && !orgId) {
      throw new Error('Team ID or Organization ID is required');
    }
    
    if (!name?.trim()) {
      throw new Error('Channel name is required');
    }
    
    const channelId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    
    return db.transaction(async () => {
      await db.insert('chat_channels', {
        id: channelId,
        name: name.trim(),
        description,
        is_private: is_private ? 1 : 0,
        is_default: is_default ? 1 : 0,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      // Add creator as channel member
      await this.addChannelMember(userId, channelId, userId, 'admin', options);
      
      return this.getChannel(userId, channelId, options);
    });
  },

  /**
   * Get single channel
   */
  async getChannel(userId, channelId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT c.*, u.name as creator_name,
        (SELECT COUNT(*) FROM channel_members cm WHERE cm.channel_id = c.id) as member_count
      FROM chat_channels c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.id = @channelId
    `;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    return db.selectOne('chat_channels', sql, { channelId });
  },

  /**
   * Get messages for a channel
   */
  async getMessages(userId, channelId, options = {}) {
    const { teamId, orgId, limit = 50, offset = 0 } = options;
    
    // Check if user is channel member
    const isMember = await this.isChannelMember(userId, channelId, options);
    if (!isMember) {
      throw new Error('Access denied to channel');
    }
    
    const sql = `
      SELECT m.*, u.name as author_name, u.email as author_email
      FROM chat_messages m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.channel_id = @channelId
      ORDER BY m.created_at DESC
      LIMIT @limit OFFSET @offset
    `;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    return db.select('chat_messages', sql, { channelId, limit, offset });
  },

  /**
   * Send message to channel
   */
  async sendMessage(userId, channelId, messageData, options = {}) {
    const { teamId, orgId } = options;
    const {
      content,
      message_type = 'text',
      attachments = '[]'
    } = messageData;
    
    if (!content?.trim()) {
      throw new Error('Message content is required');
    }
    
    // Check if user is channel member
    const isMember = await this.isChannelMember(userId, channelId, options);
    if (!isMember) {
      throw new Error('Access denied to channel');
    }
    
    const messageId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    
    return db.transaction(async () => {
      await db.insert('chat_messages', {
        id: messageId,
        channel_id: channelId,
        user_id: userId,
        content: content.trim(),
        message_type,
        attachments: typeof attachments === 'string' ? attachments : JSON.stringify(attachments),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      // Update channel last activity
      await db.update('chat_channels', 
        { last_message_at: new Date().toISOString() },
        { id: channelId }
      );
      
      return this.getMessage(userId, messageId, options);
    });
  },

  /**
   * Get single message
   */
  async getMessage(userId, messageId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT m.*, u.name as author_name, u.email as author_email
      FROM chat_messages m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.id = @messageId
    `;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    return db.selectOne('chat_messages', sql, { messageId });
  },

  /**
   * Add member to channel
   */
  async addChannelMember(userId, channelId, newUserId, role = 'member', options = {}) {
    const { teamId, orgId } = options;
    
    // Check if requester has permission
    const isAdmin = await this.isChannelMember(userId, channelId, options, 'admin');
    if (!isAdmin) {
      throw new Error('Only channel admins can add members');
    }
    
    const memberId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    
    await db.insert('channel_members', {
      id: memberId,
      channel_id: channelId,
      user_id: newUserId,
      role,
      joined_at: new Date().toISOString()
    });
    
    return this.getChannelMembers(userId, channelId, options);
  },

  /**
   * Get channel members
   */
  async getChannelMembers(userId, channelId, options = {}) {
    const { teamId, orgId } = options;
    
    const sql = `
      SELECT cm.*, u.name, u.email
      FROM channel_members cm
      LEFT JOIN users u ON cm.user_id = u.id
      WHERE cm.channel_id = @channelId
      ORDER BY cm.joined_at ASC
    `;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    return db.select('channel_members', sql, { channelId });
  },

  /**
   * Check if user is channel member
   */
  async isChannelMember(userId, channelId, options = {}, requiredRole = null) {
    const { teamId, orgId } = options;
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    const tableName = orgId ? 'org_channel_members' : 'channel_members';
    
    const queryObj = {
      where: {
        channel_id: channelId,
        user_id: userId
      },
      fields: ['role']
    };
    
    if (requiredRole) {
      queryObj.where.role = requiredRole;
    }
    
    const member = await db.selectOne(tableName, queryObj);
    
    return !!member;
  },

  /**
   * Delete message (only by author or admin)
   */
  async deleteMessage(userId, messageId, options = {}) {
    const { teamId, orgId } = options;
    
    const message = await this.getMessage(userId, messageId, options);
    if (!message) {
      throw new Error('Message not found');
    }
    
    const isAuthor = message.user_id === userId;
    const isAdmin = await this.isChannelMember(userId, message.channel_id, options, 'admin');
    
    if (!isAuthor && !isAdmin) {
      throw new Error('Only message author or channel admin can delete messages');
    }
    
    const db = orgId ? tadaDb.org(orgId) : tadaDb.teams;
    const result = await db.delete('chat_messages', { id: messageId });
    
    return {
      deleted: result.changes > 0
    };
  }
};