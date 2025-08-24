import { tadaDb } from '../database/tada-db.js';
import { uuidv7 } from 'uuidv7';
import bcrypt from 'bcryptjs';

/**
 * User service layer
 * Business logic for user operations
 */

export const userService = {
  /**
   * Create new user and their database
   */
  async createUser(userData) {
    const { name, email, password, role = 'user' } = userData;
    
    // Validate required fields
    if (!name?.trim() || !email?.trim() || !password) {
      throw new Error('Name, email, and password are required');
    }
    
    // Check if user already exists
    const existingUser = tadaDb.system.selectOne('users',
      'SELECT id FROM users WHERE email = @email',
      { email: email.toLowerCase() }
    );
    
    if (existingUser) {
      throw new Error('User already exists with this email');
    }
    
    const userId = uuidv7();
    
    return tadaDb.system.transaction(async () => {
      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);
      
      // Create user in system database
      await tadaDb.system.insert('users', {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase(),
        password_hash: passwordHash,
        role,
        created_at: new Date().toISOString()
      });
      
      // Create user's personal database
      await tadaDb.createUserDatabase(userId);
      
      // Create demo projects for new user (except admin)
      if (role !== 'admin') {
        await this.createDemoProjects(userId);
      }
      
      // Return user without password
      return {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase(),
        role,
        created_at: new Date().toISOString()
      };
    });
  },

  /**
   * Find user by email for authentication
   */
  async findByEmail(email) {
    if (!email) {
      return null;
    }
    
    return tadaDb.system.selectOne('users',
      'SELECT * FROM users WHERE email = @email',
      { email: email.toLowerCase() }
    );
  },

  /**
   * Find user by ID
   */
  async findById(id) {
    if (!id) {
      return null;
    }
    
    return tadaDb.system.selectOne('users',
      'SELECT id, name, email, role, is_active, timezone, created_at FROM users WHERE id = @id',
      { id }
    );
  },

  /**
   * Update user profile
   */
  async updateUser(userId, updates) {
    const allowedFields = ['name', 'timezone'];
    const validUpdates = {};
    
    // Only allow safe field updates
    Object.entries(updates).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        validUpdates[key] = key === 'name' ? value.trim() : value;
      }
    });
    
    if (Object.keys(validUpdates).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    validUpdates.updated_at = new Date().toISOString();
    
    return tadaDb.system.update('users', validUpdates, { id: userId });
  },

  /**
   * Change user password
   */
  async changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Current and new passwords are required');
    }
    
    return tadaDb.system.transaction(async () => {
      // Get current user
      const user = tadaDb.system.selectOne('users',
        'SELECT password_hash FROM users WHERE id = @userId',
        { userId }
      );
      
      if (!user) {
        throw new Error('User not found');
      }
      
      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isValid) {
        throw new Error('Current password is incorrect');
      }
      
      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 12);
      
      // Update password
      return tadaDb.system.update('users', 
        { 
          password_hash: newPasswordHash,
          updated_at: new Date().toISOString()
        },
        { id: userId }
      );
    });
  },

  /**
   * Create demo projects for new user
   */
  async createDemoProjects(userId) {
    const userDb = tadaDb.user(userId);
    
    return userDb.transaction(async () => {
      // Kanban project - Mobile App MVP
      const kanbanProjectId = uuidv7();
      const kanbanSettings = JSON.stringify({
        task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done', 'blocked'],
        default_status: 'to_do',
        max_task_depth: 3
      });

      await userDb.insert('projects', {
        id: kanbanProjectId,
        name: 'Mobile App MVP',
        description: 'Build a minimal viable product for our mobile application with core features',
        color: '#10b981',
        methodology: 'kanban',
        status: 'active',
        priority: 'high',
        settings: kanbanSettings,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      // Kanban tasks (hierarchical)
      const kanbanTasks = [
        { title: 'Frontend Development', parent: null, status: 'in_progress' },
        { title: 'User Authentication', parent: 'Frontend Development', status: 'done' },
        { title: 'Dashboard UI', parent: 'Frontend Development', status: 'in_progress' },
        { title: 'Profile Management', parent: 'Frontend Development', status: 'to_do' },
        
        { title: 'Backend API', parent: null, status: 'in_progress' },
        { title: 'User Endpoints', parent: 'Backend API', status: 'done' },
        { title: 'Data Validation', parent: 'Backend API', status: 'review' },
        { title: 'Error Handling', parent: 'Backend API', status: 'to_do' },
        
        { title: 'Testing & QA', parent: null, status: 'backlog' },
        { title: 'Unit Tests', parent: 'Testing & QA', status: 'to_do' },
        { title: 'Integration Tests', parent: 'Testing & QA', status: 'backlog' },
      ];

      const taskIds = new Map();
      
      for (const [index, task] of kanbanTasks.entries()) {
        const taskId = uuidv7();
        taskIds.set(task.title, taskId);
        
        const parentId = task.parent ? taskIds.get(task.parent) : null;
        const checklist = task.parent ? '[]' : JSON.stringify([
          { text: 'Initial setup and configuration', completed: true },
          { text: 'Core implementation', completed: false },
          { text: 'Testing and validation', completed: false }
        ]);
        
        await userDb.insert('tasks', {
          id: taskId,
          project_id: kanbanProjectId,
          parent_id: parentId,
          title: task.title,
          status: task.status,
          priority: 'medium',
          checklist,
          tags: '[]',
          position: index,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      // Waterfall project - Website Redesign
      const waterfallProjectId = uuidv7();
      const waterfallSettings = JSON.stringify({
        task_statuses: ['not_started', 'in_progress', 'completed', 'blocked', 'cancelled'],
        default_status: 'not_started',
        max_task_depth: 5,
        enforce_sequential: true
      });

      await userDb.insert('projects', {
        id: waterfallProjectId,
        name: 'Company Website Redesign',
        description: 'Complete redesign of company website with modern UI/UX and improved performance',
        color: '#3b82f6',
        methodology: 'waterfall',
        status: 'active',
        priority: 'medium',
        settings: waterfallSettings,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      const waterfallTasks = [
        { title: 'Discovery & Planning', status: 'completed' },
        { title: 'Design Phase', status: 'in_progress' },
        { title: 'Development Phase', status: 'not_started' },
        { title: 'Testing & Launch', status: 'not_started' }
      ];

      for (const [index, task] of waterfallTasks.entries()) {
        const taskId = uuidv7();
        await userDb.insert('tasks', {
          id: taskId,
          project_id: waterfallProjectId,
          parent_id: null,
          title: task.title,
          status: task.status,
          priority: 'high',
          checklist: JSON.stringify([
            { text: 'Stakeholder meetings', completed: task.status === 'completed' },
            { text: 'Documentation', completed: task.status === 'completed' },
            { text: 'Review and approval', completed: task.status === 'completed' }
          ]),
          tags: '[]',
          position: index,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      console.log(`✅ Demo projects created for user: ${userId}`);
    });
  },

  /**
   * Get user statistics
   */
  async getUserStats(userId) {
    const userDb = tadaDb.user(userId);
    
    const sql = `
      SELECT 
        (SELECT COUNT(*) FROM projects) as total_projects,
        (SELECT COUNT(*) FROM projects WHERE status = 'active') as active_projects,
        (SELECT COUNT(*) FROM tasks) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'completed') as completed_tasks
    `;
    
    return userDb.selectOne('projects', sql, []);
  },

  /**
   * Get user by ID (alias for findById)
   */
  async getUserById(userId) {
    return this.findById(userId);
  },

  /**
   * Get all users (admin only)
   */
  async getAllUsers(options = {}) {
    const { limit, role, orderBy = 'created_at', direction = 'desc' } = options;
    
    const queryObj = {
      fields: ['id', 'name', 'email', 'role', 'is_active', 'timezone', 'created_at', 'updated_at'],
      orderBy: { [orderBy]: direction }
    };
    
    if (limit) {
      queryObj.limit = limit;
    }
    
    if (role) {
      queryObj.where = { role };
    }
    
    return tadaDb.system.select('users', queryObj);
  },

  /**
   * Update user (admin only)
   */
  async updateUserAdmin(adminId, userId, updates) {
    // Verify admin permissions
    const admin = await this.findById(adminId);
    if (!admin || admin.role !== 'admin') {
      throw new Error('Access denied - Admin privileges required');
    }
    
    const allowedFields = ['name', 'email', 'role', 'hourlyRate', 'timezone'];
    const validUpdates = {};
    
    // Filter and validate updates
    Object.entries(updates).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        if (key === 'name') {
          validUpdates[key] = value.trim();
        } else if (key === 'email') {
          validUpdates[key] = value.toLowerCase().trim();
        } else if (key === 'hourlyRate') {
          validUpdates['hourly_rate'] = value;
        } else {
          validUpdates[key] = value;
        }
      }
    });
    
    if (Object.keys(validUpdates).length === 0) {
      throw new Error('No valid fields to update');
    }
    
    return tadaDb.system.transaction(async () => {
      // Check if user exists
      const existingUser = await this.findById(userId);
      if (!existingUser) {
        throw new Error('User not found');
      }
      
      // Check email uniqueness if email is being updated
      if (validUpdates.email) {
        const emailUser = await this.findByEmail(validUpdates.email);
        if (emailUser && emailUser.id !== userId) {
          throw new Error('Email already exists');
        }
      }
      
      validUpdates.updated_at = new Date().toISOString();
      
      const result = await tadaDb.system.update('users', validUpdates, { id: userId });
      
      if (result.changes === 0) {
        throw new Error('User not found or no changes made');
      }
      
      return this.findById(userId);
    });
  },

  /**
   * Delete user and all associated data
   */
  async deleteUser(userId) {
    return tadaDb.system.transaction(async () => {
      // Delete user's personal database
      await tadaDb.deleteUserDatabase(userId);
      
      // Remove from teams
      await tadaDb.teams.delete('team_members', { user_id: userId });
      
      // Delete from system
      const result = await tadaDb.system.delete('users', { id: userId });
      
      return {
        deleted: result.changes > 0
      };
    });
  }
};