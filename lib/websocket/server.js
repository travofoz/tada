import { Server as SocketIOServer } from 'socket.io';
import { database, userDb } from '@/lib/database/db';
import jwt from 'jsonwebtoken';

let io = null;

export function initializeWebSocket(server) {
  if (io) {
    return io;
  }

  io = new SocketIOServer(server, {
    path: '/api/websocket',
    addTrailingSlash: false,
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      // Verify JWT token
      const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET);
      const user = userDb.findById(decoded.sub);
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.name} connected (${socket.userId})`);

    // Join user-specific room
    socket.join(`user:${socket.userId}`);

    // Join team rooms based on memberships
    const teamMemberships = database.select(
      'SELECT team_id FROM team_memberships WHERE user_id = ? AND status = "active"',
      [socket.userId]
    );
    
    teamMemberships.forEach(membership => {
      socket.join(`team:${membership.team_id}`);
    });

    // Handle real-time events
    socket.on('join-project', (projectId) => {
      // Verify user has access to project
      const project = database.selectOne(
        'SELECT * FROM projects WHERE id = ? AND (owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ? AND status = "active"))',
        [projectId, socket.userId, socket.userId]
      );
      
      if (project) {
        socket.join(`project:${projectId}`);
        socket.emit('joined-project', { projectId });
      }
    });

    socket.on('leave-project', (projectId) => {
      socket.leave(`project:${projectId}`);
      socket.emit('left-project', { projectId });
    });

    // Task collaboration events
    socket.on('task-typing', (data) => {
      socket.to(`project:${data.projectId}`).emit('user-typing', {
        taskId: data.taskId,
        userId: socket.userId,
        userName: socket.user.name,
        isTyping: data.isTyping
      });
    });

    socket.on('task-cursor', (data) => {
      socket.to(`project:${data.projectId}`).emit('cursor-position', {
        taskId: data.taskId,
        userId: socket.userId,
        userName: socket.user.name,
        position: data.position
      });
    });

    // Presence tracking
    socket.on('update-presence', (data) => {
      socket.presence = {
        status: data.status || 'online',
        lastSeen: new Date(),
        currentPage: data.currentPage
      };

      // Broadcast presence to teams
      teamMemberships.forEach(membership => {
        socket.to(`team:${membership.team_id}`).emit('presence-update', {
          userId: socket.userId,
          userName: socket.user.name,
          presence: socket.presence
        });
      });
    });

    // Chat-specific events
    socket.on('join-channel', (channelId) => {
      // Verify user has access to channel
      const channel = database.selectOne(
        `SELECT c.* FROM channels c
         JOIN teams t ON c.team_id = t.id
         JOIN team_memberships tm ON t.id = tm.team_id
         WHERE c.id = ? AND tm.user_id = ? AND tm.status = 'active'`,
        [channelId, socket.userId]
      );
      
      if (channel) {
        socket.join(`channel:${channelId}`);
        socket.emit('joined-channel', { channelId });
      }
    });

    socket.on('leave-channel', (channelId) => {
      socket.leave(`channel:${channelId}`);
      socket.emit('left-channel', { channelId });
    });

    socket.on('start-typing', (data) => {
      socket.to(`channel:${data.channelId}`).emit('user-typing', {
        channelId: data.channelId,
        userId: socket.userId,
        userName: socket.user.name,
        isTyping: true
      });
    });

    socket.on('stop-typing', (data) => {
      socket.to(`channel:${data.channelId}`).emit('user-typing', {
        channelId: data.channelId,
        userId: socket.userId,
        userName: socket.user.name,
        isTyping: false
      });
    });

    socket.on('disconnect', () => {
      console.log(`User ${socket.user.name} disconnected`);
      
      // Broadcast offline status to teams
      teamMemberships.forEach(membership => {
        socket.to(`team:${membership.team_id}`).emit('presence-update', {
          userId: socket.userId,
          userName: socket.user.name,
          presence: { status: 'offline', lastSeen: new Date() }
        });
      });
    });
  });

  return io;
}

export function getWebSocketInstance() {
  return io;
}

// Helper functions to broadcast events
export const broadcast = {
  // Broadcast task updates
  taskUpdated: (taskId, task, userId) => {
    if (!io) return;
    
    io.to(`project:${task.project_id}`).emit('task-updated', {
      taskId,
      task,
      updatedBy: userId
    });
  },

  // Broadcast new task created
  taskCreated: (task, userId) => {
    if (!io) return;
    
    io.to(`project:${task.project_id}`).emit('task-created', {
      task,
      createdBy: userId
    });
  },

  // Broadcast timer events
  timerStarted: (timerId, userId) => {
    if (!io) return;
    
    io.to(`user:${userId}`).emit('timer-started', { timerId });
  },

  timerStopped: (sessionData, userId) => {
    if (!io) return;
    
    io.to(`user:${userId}`).emit('timer-stopped', { sessionData });
  },

  // Broadcast team events
  teamMemberJoined: (teamId, user, invitedBy) => {
    if (!io) return;
    
    io.to(`team:${teamId}`).emit('member-joined', {
      user,
      invitedBy,
      timestamp: new Date()
    });
  },

  // Broadcast notification
  notification: (userId, notification) => {
    if (!io) return;
    
    io.to(`user:${userId}`).emit('notification', notification);
  },

  // Chat system broadcasts
  messagePosted: (channelId, message) => {
    if (!io) return;
    io.to(`channel:${channelId}`).emit('message-posted', { 
      channelId,
      message 
    });
  },

  channelCreated: (teamId, channel, createdBy) => {
    if (!io) return;
    io.to(`team:${teamId}`).emit('channel-created', { 
      channel, 
      createdBy 
    });
  },

  messageReaction: (channelId, messageId, reaction, userId) => {
    if (!io) return;
    io.to(`channel:${channelId}`).emit('message-reaction', { 
      channelId,
      messageId, 
      reaction, 
      userId 
    });
  },

  userJoinedChannel: (channelId, userId, userName) => {
    if (!io) return;
    io.to(`channel:${channelId}`).emit('user-joined-channel', { 
      channelId, 
      userId, 
      userName 
    });
  },

  userLeftChannel: (channelId, userId, userName) => {
    if (!io) return;
    io.to(`channel:${channelId}`).emit('user-left-channel', { 
      channelId, 
      userId, 
      userName 
    });
  }
};