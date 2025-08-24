import { tadaDb } from '@/lib/database/tada-db';
import { uuidv7 } from 'uuidv7';

/**
 * Comments service layer
 * Business logic for comment operations on projects and tasks
 */
export const commentService = {
  /**
   * Get comments for a resource (project or task)
   */
  async getComments(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId, parentId, orderBy = 'created_at', direction = 'asc', limit } = options;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    // Build query object
    const queryObj = {
      where: {
        resource_type: resourceType,
        resource_id: resourceId
      },
      orderBy: { [orderBy]: direction }
    };
    
    if (parentId !== undefined) {
      if (parentId === null) {
        // Handle IS NULL - query builder needs to support this
        queryObj.where.parent_comment_id = null;
      } else {
        queryObj.where.parent_comment_id = parentId;
      }
    }
    
    if (limit) {
      queryObj.limit = limit;
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    return db.select(tableName, queryObj);
  },

  /**
   * Get comments for project
   */
  async getProjectComments(userId, projectId, options = {}) {
    return this.getComments(userId, 'project', projectId, options);
  },

  /**
   * Get comments for task
   */
  async getTaskComments(userId, taskId, options = {}) {
    return this.getComments(userId, 'task', taskId, options);
  },

  /**
   * Create new comment
   */
  async createComment(userId, resourceType, resourceId, commentData, options = {}) {
    const { teamId, orgId } = options;
    const {
      content,
      parent_comment_id = null
    } = commentData;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    if (!content?.trim()) {
      throw new Error('Comment content is required');
    }
    
    const commentId = uuidv7();
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    return db.transaction(async () => {
      // Verify parent comment exists if specified
      if (parent_comment_id) {
        const parentComment = await db.selectOne(tableName, {
          where: { id: parent_comment_id }
        });
        
        if (!parentComment) {
          throw new Error('Parent comment not found');
        }
        
        if (parentComment.resource_type !== resourceType || parentComment.resource_id !== resourceId) {
          throw new Error('Parent comment must be on the same resource');
        }
      }
      
      const insertData = {
        id: commentId,
        resource_type: resourceType,
        resource_id: resourceId,
        content: content.trim(),
        parent_comment_id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Add user_id for org/team comments
      if (orgId || teamId) {
        insertData.user_id = userId;
      }
      
      await db.insert(tableName, insertData);
      
      return this.getComment(userId, commentId, options);
    });
  },

  /**
   * Create project comment
   */
  async createProjectComment(userId, projectId, commentData, options = {}) {
    return this.createComment(userId, 'project', projectId, commentData, options);
  },

  /**
   * Create task comment
   */
  async createTaskComment(userId, taskId, commentData, options = {}) {
    return this.createComment(userId, 'task', taskId, commentData, options);
  },

  /**
   * Get single comment
   */
  async getComment(userId, commentId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    return db.selectOne(tableName, { where: { id: commentId } });
  },

  /**
   * Update comment
   */
  async updateComment(userId, commentId, updates, options = {}) {
    const { teamId, orgId } = options;
    
    const comment = await this.getComment(userId, commentId, options);
    if (!comment) {
      throw new Error('Comment not found');
    }
    
    // Only allow content updates
    if (!updates.content?.trim()) {
      throw new Error('Comment content is required');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    const updateData = {
      content: updates.content.trim(),
      updated_at: new Date().toISOString()
    };
    
    const result = await db.update(tableName, updateData, { id: commentId });
    
    if (result.changes === 0) {
      throw new Error('Comment not found or no changes made');
    }
    
    return this.getComment(userId, commentId, options);
  },

  /**
   * Delete comment and all replies
   */
  async deleteComment(userId, commentId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    return db.transaction(async () => {
      // Get comment to verify ownership (for user comments)
      const comment = await this.getComment(userId, commentId, options);
      if (!comment) {
        throw new Error('Comment not found');
      }
      
      // For user comments, verify ownership
      if (!orgId && !teamId && comment.user_id && comment.user_id !== userId) {
        throw new Error('Cannot delete comment belonging to another user');
      }
      
      // Get all reply comments recursively
      const getAllReplies = async (parentId) => {
        const replies = await db.select(tableName, {
          where: { parent_comment_id: parentId }
        });
        
        let allReplies = [...replies];
        for (const reply of replies) {
          const childReplies = await getAllReplies(reply.id);
          allReplies = allReplies.concat(childReplies);
        }
        return allReplies;
      };
      
      const allReplies = await getAllReplies(commentId);
      const allCommentIds = [commentId, ...allReplies.map(r => r.id)];
      
      // Delete all comments (parent and replies)
      let deletedCount = 0;
      for (const id of allCommentIds) {
        const result = await db.delete(tableName, { id });
        deletedCount += result.changes;
      }
      
      return {
        deletedCount,
        deletedCommentIds: allCommentIds
      };
    });
  },

  /**
   * Get comment thread (comment with all nested replies)
   */
  async getCommentThread(userId, commentId, options = {}) {
    const { teamId, orgId } = options;
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    const rootComment = await this.getComment(userId, commentId, options);
    if (!rootComment) return null;
    
    // Recursive CTE to get all replies
    const sql = `
      WITH RECURSIVE comment_thread AS (
        SELECT *, 0 as depth FROM ${tableName} WHERE id = @commentId
        UNION ALL
        SELECT c.*, ct.depth + 1
        FROM ${tableName} c
        INNER JOIN comment_thread ct ON c.parent_comment_id = ct.id
      )
      SELECT * FROM comment_thread ORDER BY depth, created_at ASC
    `;
    
    return db.select(tableName, sql, { commentId });
  },

  /**
   * Get comment statistics for resource
   */
  async getCommentStats(userId, resourceType, resourceId, options = {}) {
    const { teamId, orgId } = options;
    
    if (!['project', 'task'].includes(resourceType)) {
      throw new Error('Resource type must be "project" or "task"');
    }
    
    const db = orgId ? tadaDb.org(orgId) : teamId ? tadaDb.teams : tadaDb.user(userId);
    const tableName = orgId ? 'org_comments' : 'comments';
    
    const sql = `
      SELECT 
        COUNT(*) as total_comments,
        COUNT(CASE WHEN parent_comment_id IS NULL THEN 1 END) as root_comments,
        COUNT(CASE WHEN parent_comment_id IS NOT NULL THEN 1 END) as replies,
        COUNT(DISTINCT ${orgId || teamId ? 'user_id' : 'id'}) as unique_commenters
      FROM ${tableName}
      WHERE resource_type = @resourceType AND resource_id = @resourceId
    `;
    
    return db.selectOne(tableName, sql, { resourceType, resourceId });
  }
};