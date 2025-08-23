"use client";

import { io } from 'socket.io-client';
import { getSession } from 'next-auth/react';

let socket = null;

export const initializeWebSocket = async () => {
  if (socket) {
    return socket;
  }

  const session = await getSession();
  if (!session) {
    console.warn('No session available for WebSocket connection');
    return null;
  }

  socket = io({
    path: '/api/websocket',
    auth: {
      token: session.accessToken || 'mock-token-for-dev'
    },
    autoConnect: false
  });

  socket.on('connect', () => {
    console.log('✅ WebSocket connected');
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ WebSocket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('WebSocket connection error:', error);
  });

  socket.connect();
  return socket;
};

export const getSocket = () => socket;

export const websocketAPI = {
  // Project collaboration
  joinProject: (projectId) => {
    socket?.emit('join-project', projectId);
  },

  leaveProject: (projectId) => {
    socket?.emit('leave-project', projectId);
  },

  // Task collaboration
  startTyping: (taskId, projectId) => {
    socket?.emit('task-typing', { taskId, projectId, isTyping: true });
  },

  stopTyping: (taskId, projectId) => {
    socket?.emit('task-typing', { taskId, projectId, isTyping: false });
  },

  updateCursor: (taskId, projectId, position) => {
    socket?.emit('task-cursor', { taskId, projectId, position });
  },

  // Presence
  updatePresence: (status, currentPage) => {
    socket?.emit('update-presence', { status, currentPage });
  },

  // Event listeners
  onTaskUpdated: (callback) => {
    socket?.on('task-updated', callback);
  },

  onTaskCreated: (callback) => {
    socket?.on('task-created', callback);
  },

  onUserTyping: (callback) => {
    socket?.on('user-typing', callback);
  },

  onCursorPosition: (callback) => {
    socket?.on('cursor-position', callback);
  },

  onPresenceUpdate: (callback) => {
    socket?.on('presence-update', callback);
  },

  onMemberJoined: (callback) => {
    socket?.on('member-joined', callback);
  },

  onNotification: (callback) => {
    socket?.on('notification', callback);
  },

  onTimerStarted: (callback) => {
    socket?.on('timer-started', callback);
  },

  onTimerStopped: (callback) => {
    socket?.on('timer-stopped', callback);
  },

  // Chat system methods
  joinChannel: (channelId) => {
    socket?.emit('join-channel', channelId);
  },

  leaveChannel: (channelId) => {
    socket?.emit('leave-channel', channelId);
  },

  startTyping: (channelId, teamSlug) => {
    socket?.emit('start-typing', { channelId });
  },

  stopTyping: (channelId, teamSlug) => {
    socket?.emit('stop-typing', { channelId });
  },

  // Chat event listeners
  onMessagePosted: (callback) => {
    socket?.on('message-posted', callback);
  },

  onChannelCreated: (callback) => {
    socket?.on('channel-created', callback);
  },

  onUserTyping: (callback) => {
    socket?.on('user-typing', callback);
  },

  onMessageReaction: (callback) => {
    socket?.on('message-reaction', callback);
  },

  onUserJoinedChannel: (callback) => {
    socket?.on('user-joined-channel', callback);
  },

  onUserLeftChannel: (callback) => {
    socket?.on('user-left-channel', callback);
  },

  onJoinedChannel: (callback) => {
    socket?.on('joined-channel', callback);
  },

  onLeftChannel: (callback) => {
    socket?.on('left-channel', callback);
  }
};