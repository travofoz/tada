import { tadaDb } from '../database/tada-db.js';
import bcrypt from 'bcryptjs';

/**
 * Users Service
 * Handles user management, authentication, and profiles
 * @module UsersService
 */
export const usersService = {
  /**
   * Get user by ID
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>} User object (without password) or null
   */
  async getUser(userId) {
    const db = tadaDb.system;
    const user = db.selectOne('users', { where: { id: userId } });
    
    if (user) {
      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    
    return null;
  },

  /**
   * Get user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User object or null
   */
  async getUserByEmail(email) {
    const db = tadaDb.system;
    return db.selectOne('users', { where: { email } });
  },

  /**
   * Create new user
   * @param {Object} userData - User data
   * @param {string} userData.email - User email
   * @param {string} userData.password - User password (will be hashed)
   * @param {string} [userData.name] - User display name
   * @param {string} [userData.role='user'] - User role
   * @returns {Promise<Object>} Created user (without password)
   */
  async createUser(userData) {
    const { uuidv7 } = await import('uuidv7');
    const db = tadaDb.system;
    
    // Check if user already exists
    const existingUser = db.selectOne('users', { where: { email: userData.email } });
    if (existingUser) {
      throw new Error('User already exists with this email');
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const user = {
      id: uuidv7(),
      email: userData.email,
      password_hash: hashedPassword,
      name: userData.name || null,
      role: userData.role || 'user',
      is_active: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    db.insert('users', user);
    
    // Initialize user database
    tadaDb.user(user.id);
    
    // Return user without password
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  },

  /**
   * Update user
   * @param {string} userId - User ID
   * @param {Object} updates - Fields to update (password will be hashed if provided)
   * @returns {Promise<Object>} Updated user (without password)
   */
  async updateUser(userId, updates) {
    const db = tadaDb.system;
    
    const updateData = { ...updates };
    
    // Hash password if provided
    if (updateData.password) {
      updateData.password_hash = await bcrypt.hash(updateData.password, 12);
      delete updateData.password;
    }
    
    updateData.updated_at = new Date().toISOString();

    db.update('users', updateData, { id: userId });

    const user = db.selectOne('users', { where: { id: userId } });
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  },

  /**
   * Verify user password
   * @param {string} email - User email
   * @param {string} password - Plain text password
   * @returns {Promise<Object|null>} User object (without password) or null if invalid
   */
  async verifyPassword(email, password) {
    const db = tadaDb.system;
    const user = db.selectOne('users', { where: { email } });
    
    if (!user || !user.active) {
      return null;
    }
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return null;
    }
    
    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  },

  /**
   * Get all users (admin only)
   * @param {Object} [options] - Query options
   * @param {number} [options.limit=100] - Max results to return
   * @param {boolean} [options.activeOnly=true] - Only active users
   * @returns {Promise<Array>} Array of users (without passwords)
   */
  async getAllUsers(options = {}) {
    const { limit = 100, activeOnly = true } = options;
    const db = tadaDb.system;
    
    const where = {};
    if (activeOnly) where.active = true;
    
    const users = db.select('users', {
      where,
      orderBy: { created_at: 'desc' },
      limit
    });
    
    // Remove passwords from all users
    return users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  },

  /**
   * Deactivate user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Updated user
   */
  async deactivateUser(userId) {
    const db = tadaDb.system;
    
    db.update('users', 
      { active: false, updated_at: new Date().toISOString() }, 
      { id: userId }
    );

    const user = db.selectOne('users', { where: { id: userId } });
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  },

  /**
   * Get user statistics
   * @returns {Promise<Object>} User statistics
   */
  async getUserStats() {
    const db = tadaDb.system;
    
    const allUsers = db.select('users', {});
    const activeUsers = allUsers.filter(u => u.active);
    const recentUsers = allUsers.filter(u => {
      const createdAt = new Date(u.created_at);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return createdAt > weekAgo;
    });
    
    return {
      total: allUsers.length,
      active: activeUsers.length,
      inactive: allUsers.length - activeUsers.length,
      recentSignups: recentUsers.length
    };
  }
};