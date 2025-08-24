import { tadaDb } from '@/lib/database/tada-db';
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
    const existingUser = tadaDb.system.queryOne(
      'SELECT id FROM users WHERE email = @email',
      { email: email.toLowerCase() }
    );
    
    if (existingUser) {
      throw new Error('User already exists with this email');
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);
    const userId = uuidv7();
    
    try {
      // Create user in system database
      tadaDb.system.execute(`
        INSERT INTO users (id, name, email, password_hash, role, created_at) 
        VALUES (@id, @name, @email, @passwordHash, @role, CURRENT_TIMESTAMP)
      `, {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase(),
        passwordHash,
        role
      });
      
      // Create user's personal database
      await tadaDb.createUserDatabase(userId);
      
      // Create demo projects for new user
      await this.createDemoProjects(userId);
      
      // Return user without password
      return {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase(),
        role,
        created_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('User creation failed:', error);
      throw new Error('Failed to create user account');
    }
  },

  /**
   * Find user by email for authentication
   */
  async findByEmail(email) {
    if (!email) {
      return null;
    }
    
    return tadaDb.system.queryOne(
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
    
    return tadaDb.system.queryOne(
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
    
    const updateFields = Object.keys(validUpdates).map(key => `${key} = @${key}`);
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    
    const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = @userId`;
    const params = { userId, ...validUpdates };
    
    return tadaDb.system.execute(sql, params);
  },

  /**
   * Change user password
   */
  async changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Current and new passwords are required');
    }
    
    // Get current user
    const user = tadaDb.system.queryOne(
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
    return tadaDb.system.execute(`
      UPDATE users SET password_hash = @newPasswordHash, updated_at = CURRENT_TIMESTAMP 
      WHERE id = @userId
    `, {
      userId,
      newPasswordHash
    });
  },

  /**
   * Create demo projects for new user
   */
  async createDemoProjects(userId) {
    // Kanban project - Mobile App MVP
    const kanbanProjectId = uuidv7();
    const kanbanSettings = JSON.stringify({
      task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done', 'blocked'],
      default_status: 'to_do',
      max_task_depth: 3
    });

    tadaDb.user(userId).execute(`
      INSERT INTO projects (id, name, description, color, methodology, status, priority, settings)
      VALUES (@id, @name, @description, @color, @methodology, @status, @priority, @settings)
    `, {
      id: kanbanProjectId,
      name: 'Mobile App MVP',
      description: 'Build a minimal viable product for our mobile application with core features',
      color: '#10b981',
      methodology: 'kanban',
      status: 'active',
      priority: 'high',
      settings: kanbanSettings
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
    
    kanbanTasks.forEach((task, index) => {
      const taskId = uuidv7();
      taskIds.set(task.title, taskId);
      
      const parentId = task.parent ? taskIds.get(task.parent) : null;
      const checklist = task.parent ? '[]' : JSON.stringify([
        { text: 'Initial setup and configuration', completed: true },
        { text: 'Core implementation', completed: false },
        { text: 'Testing and validation', completed: false }
      ]);
      
      tadaDb.user(userId).execute(`
        INSERT INTO tasks (id, project_id, parent_id, title, status, priority, checklist, position)
        VALUES (@id, @projectId, @parentId, @title, @status, @priority, @checklist, @position)
      `, {
        id: taskId,
        projectId: kanbanProjectId,
        parentId,
        title: task.title,
        status: task.status,
        priority: 'medium',
        checklist,
        position: index
      });
    });

    // Waterfall project - Website Redesign
    const waterfallProjectId = uuidv7();
    const waterfallSettings = JSON.stringify({
      task_statuses: ['not_started', 'in_progress', 'completed', 'blocked', 'cancelled'],
      default_status: 'not_started',
      max_task_depth: 5,
      enforce_sequential: true
    });

    tadaDb.user(userId).execute(`
      INSERT INTO projects (id, name, description, color, methodology, status, priority, settings)
      VALUES (@id, @name, @description, @color, @methodology, @status, @priority, @settings)
    `, {
      id: waterfallProjectId,
      name: 'Company Website Redesign',
      description: 'Complete redesign of company website with modern UI/UX and improved performance',
      color: '#3b82f6',
      methodology: 'waterfall',
      status: 'active',
      priority: 'medium',
      settings: waterfallSettings
    });

    const waterfallTasks = [
      { title: 'Discovery & Planning', status: 'completed' },
      { title: 'Design Phase', status: 'in_progress' },
      { title: 'Development Phase', status: 'not_started' },
      { title: 'Testing & Launch', status: 'not_started' }
    ];

    waterfallTasks.forEach((task, index) => {
      const taskId = uuidv7();
      tadaDb.user(userId).execute(`
        INSERT INTO tasks (id, project_id, parent_id, title, status, priority, checklist, position)
        VALUES (@id, @projectId, @parentId, @title, @status, @priority, @checklist, @position)
      `, {
        id: taskId,
        projectId: waterfallProjectId,
        parentId: null,
        title: task.title,
        status: task.status,
        priority: 'high',
        checklist: JSON.stringify([
          { text: 'Stakeholder meetings', completed: task.status === 'completed' },
          { text: 'Documentation', completed: task.status === 'completed' },
          { text: 'Review and approval', completed: task.status === 'completed' }
        ]),
        position: index
      });
    });

    console.log(`✅ Demo projects created for user: ${userId}`);
  }
};