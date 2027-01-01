// Auto-generated AI Assistant Tools
// Generated from @tool JSDoc comments in API routes

export const generatedTools = [
  {
    name: 'getActivities',
    description: 'Get activities for user, team, or organization',
    endpoint: '/api/activities',
    method: 'GET',
    parameters:     {
          "teamId": {
                "type": "string",
                "description": "Team ID for team activities",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org activities",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return (default: 50)",
                "required": false
          },
          "actionType": {
                "type": "string",
                "description": "Filter by action type (created, updated, deleted, etc.)",
                "required": false
          },
          "resourceType": {
                "type": "string",
                "description": "Filter by resource type (project, task, etc.)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/activities?${queryParams}`);
      if (!response.ok) throw new Error(`getActivities failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateUserAdmin',
    description: 'Update a user (admin only)',
    endpoint: '/api/admin/users/[id]',
    method: 'PUT',
    parameters:     {
          "id": {
                "type": "string",
                "description": "User ID to update",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Updated name",
                "required": false
          },
          "email": {
                "type": "string",
                "description": "Updated email",
                "required": false
          },
          "role": {
                "type": "string",
                "description": "Updated role (user, admin)",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Updated hourly rate",
                "required": false
          },
          "timezone": {
                "type": "string",
                "description": "Updated timezone",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/admin/users/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateUserAdmin failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteUserAdmin',
    description: 'Delete a user (admin only)',
    endpoint: '/api/admin/users/[id]',
    method: 'PUT',
    parameters:     {
          "id": {
                "type": "string",
                "description": "User ID to delete",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/admin/users/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteUserAdmin failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getAllUsers',
    description: 'Get all users in the system (admin only)',
    endpoint: '/api/admin/users',
    method: 'GET',
    parameters:     {
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          },
          "role": {
                "type": "string",
                "description": "Filter by user role",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, name, email)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/admin/users?${queryParams}`);
      if (!response.ok) throw new Error(`getAllUsers failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createUser',
    description: 'Create a new user in the system (admin only)',
    endpoint: '/api/admin/users',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "User name (required)",
                "required": true
          },
          "email": {
                "type": "string",
                "description": "User email (required)",
                "required": true
          },
          "role": {
                "type": "string",
                "description": "User role (user, admin) - default: user",
                "required": false
          },
          "password": {
                "type": "string",
                "description": "User password (if not provided, temporary password generated)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/admin/users?${queryParams}`);
      if (!response.ok) throw new Error(`createUser failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'estimateTaskWithAI',
    description: 'AI-powered task estimation using Cloudflare Workers AI',
    endpoint: '/api/ai/estimate-task',
    method: 'POST',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Project name",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Project/task description (required)",
                "required": true
          },
          "taskType": {
                "type": "string",
                "description": "Type of task (feature, bug-fix, project, etc)",
                "required": false
          },
          "complexity": {
                "type": "string",
                "description": "Complexity level (low, medium, high, very-high)",
                "required": false
          },
          "prompt": {
                "type": "string",
                "description": "Custom AI prompt",
                "required": false
          },
          "similarTasks": {
                "type": "array",
                "items": {
                      "type": "string"
                },
                "description": "Array of similar task descriptions",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai/estimate-task?${queryParams}`);
      if (!response.ok) throw new Error(`estimateTaskWithAI failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'archiveAIConversation',
    description: 'Archive AI conversation (soft delete)',
    endpoint: '/api/ai-conversations/[id]/archive',
    method: 'POST',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Conversation ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations/[id]/archive?${queryParams}`);
      if (!response.ok) throw new Error(`archiveAIConversation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getAIConversation',
    description: 'Get a specific AI conversation by ID with full conversation history',
    endpoint: '/api/ai-conversations/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Conversation ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getAIConversation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateAIConversation',
    description: 'Update AI conversation (append messages, change name, etc.)',
    endpoint: '/api/ai-conversations/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Conversation ID",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Conversation name",
                "required": false
          },
          "conversation_history": {
                "type": "array",
                "description": "Updated conversation history",
                "required": false
          },
          "tool_count": {
                "type": "number",
                "description": "Updated tool count",
                "required": false
          },
          "token_usage": {
                "type": "object",
                "description": "Updated token usage statistics",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Conversation status (active, archived, completed)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateAIConversation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteAIConversation',
    description: 'Delete AI conversation permanently',
    endpoint: '/api/ai-conversations/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Conversation ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteAIConversation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getAIConversations',
    description: 'Get list of AI assistant conversations',
    endpoint: '/api/ai-conversations',
    method: 'GET',
    parameters:     {
          "status": {
                "type": "string",
                "description": "Filter by status (active, archived, completed)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, name)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations?${queryParams}`);
      if (!response.ok) throw new Error(`getAIConversations failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createAIConversation',
    description: 'Create or save new AI assistant conversation',
    endpoint: '/api/ai-conversations',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Conversation name",
                "required": false
          },
          "conversation_history": {
                "type": "array",
                "description": "Array of conversation messages",
                "required": true
          },
          "tool_count": {
                "type": "number",
                "description": "Number of tools available",
                "required": false
          },
          "token_usage": {
                "type": "object",
                "description": "Token usage statistics",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations?${queryParams}`);
      if (!response.ok) throw new Error(`createAIConversation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getAIConversationStats',
    description: 'Get AI conversation statistics and analytics',
    endpoint: '/api/ai-conversations/stats',
    method: 'GET',
    parameters: {},
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/ai-conversations/stats?${queryParams}`);
      if (!response.ok) throw new Error(`getAIConversationStats failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_analytics_dashboard',
    description: 'Get analytics dashboard data including task completion rates, time tracking, and project progress',
    endpoint: '/api/analytics',
    method: 'GET',
    parameters:     {
          "period": {
                "type": "string",
                "description": "Time period for analytics (day, week, month, quarter, year)",
                "required": true
          },
          "context": {
                "type": "string",
                "description": "Analytics context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team analytics",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org analytics",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/analytics?${queryParams}`);
      if (!response.ok) throw new Error(`get_analytics_dashboard failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'registerUser',
    description: 'Register a new user account and create their database',
    endpoint: '/api/auth/register',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "User's full name (required)",
                "required": true
          },
          "email": {
                "type": "string",
                "description": "User's email address (required)",
                "required": true
          },
          "password": {
                "type": "string",
                "description": "User's password (required, min 8 chars)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/auth/register?${queryParams}`);
      if (!response.ok) throw new Error(`registerUser failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_category',
    description: 'Get a specific category by ID',
    endpoint: '/api/categories/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Category ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/categories/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`get_category failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_category',
    description: 'Update an existing category',
    endpoint: '/api/categories/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Category ID",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Updated category name",
                "required": false
          },
          "color": {
                "type": "string",
                "description": "Updated category color",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Updated category description",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/categories/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`update_category failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'delete_category',
    description: 'Delete a category by ID',
    endpoint: '/api/categories/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Category ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/categories/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`delete_category failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'list_categories',
    description: 'List all categories in the current context',
    endpoint: '/api/categories',
    method: 'GET',
    parameters:     {
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/categories?${queryParams}`);
      if (!response.ok) throw new Error(`list_categories failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'create_category',
    description: 'Create a new category',
    endpoint: '/api/categories',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Category name",
                "required": true
          },
          "color": {
                "type": "string",
                "description": "Category color (hex code)",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Category description",
                "required": false
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/categories?${queryParams}`);
      if (!response.ok) throw new Error(`create_category failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getChatMessages',
    description: 'Get messages for a chat channel',
    endpoint: '/api/chat/channels/[id]/messages',
    method: 'GET',
    parameters:     {
          "channelId": {
                "type": "string",
                "description": "Channel ID (from URL path)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team channels",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org channels",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Message limit (default 50)",
                "required": false
          },
          "offset": {
                "type": "number",
                "description": "Message offset for pagination",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/channels/[id]/messages?${queryParams}`);
      if (!response.ok) throw new Error(`getChatMessages failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'sendChatMessage',
    description: 'Send a message to a chat channel',
    endpoint: '/api/chat/channels/[id]/messages',
    method: 'GET',
    parameters:     {
          "channelId": {
                "type": "string",
                "description": "Channel ID (from URL path)",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Message content (required)",
                "required": true
          },
          "replyToMessageId": {
                "type": "string",
                "description": "ID of message being replied to",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team channels",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org channels",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/channels/[id]/messages?${queryParams}`);
      if (!response.ok) throw new Error(`sendChatMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getChatChannels',
    description: 'Get chat channels for team or organization',
    endpoint: '/api/chat/channels',
    method: 'GET',
    parameters:     {
          "teamId": {
                "type": "string",
                "description": "Team ID for team chat channels",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org chat channels",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/channels?${queryParams}`);
      if (!response.ok) throw new Error(`getChatChannels failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createChatChannel',
    description: 'Create a new chat channel',
    endpoint: '/api/chat/channels',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Channel name (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Channel description",
                "required": false
          },
          "isPrivate": {
                "type": "boolean",
                "description": "Whether channel is private",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team channels",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org channels",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/channels?${queryParams}`);
      if (!response.ok) throw new Error(`createChatChannel failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateChatMessage',
    description: 'Update a chat message (edit content)',
    endpoint: '/api/chat/messages/[id]',
    method: 'DELETE',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Updated message content (required)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team messages",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org messages",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/messages/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateChatMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteChatMessage',
    description: 'Delete a chat message',
    endpoint: '/api/chat/messages/[id]',
    method: 'DELETE',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team messages",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org messages",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/chat/messages/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteChatMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getClipboardItem',
    description: 'Get single clipboard item by ID',
    endpoint: '/api/clipboard/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Clipboard item ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getClipboardItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateClipboardItem',
    description: 'Update clipboard item',
    endpoint: '/api/clipboard/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Clipboard item ID",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "Updated title",
                "required": false
          },
          "content": {
                "type": "string",
                "description": "Updated content",
                "required": false
          },
          "contentType": {
                "type": "string",
                "description": "Updated content type",
                "required": false
          },
          "tags": {
                "type": "array",
                "items": {
                      "type": "string"
                },
                "description": "Updated tags array",
                "required": false
          },
          "isFavorite": {
                "type": "boolean",
                "description": "Updated favorite status",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateClipboardItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteClipboardItem',
    description: 'Delete clipboard item',
    endpoint: '/api/clipboard/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Clipboard item ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteClipboardItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'useClipboardItem',
    description: 'Record usage of clipboard item (increments counter and updates last used)',
    endpoint: '/api/clipboard/[id]/use',
    method: 'POST',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Clipboard item ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard/[id]/use?${queryParams}`);
      if (!response.ok) throw new Error(`useClipboardItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getClipboardItems',
    description: 'Get all clipboard items for user with filtering options',
    endpoint: '/api/clipboard',
    method: 'GET',
    parameters:     {
          "q": {
                "type": "string",
                "description": "Search query to filter items",
                "required": false
          },
          "type": {
                "type": "string",
                "description": "Filter by content type (text, url, code, etc)",
                "required": false
          },
          "favorites": {
                "type": "string",
                "description": "Set to 'true' to get only favorite items",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return (default: 50)",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard?${queryParams}`);
      if (!response.ok) throw new Error(`getClipboardItems failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createClipboardItem',
    description: 'Create new clipboard item',
    endpoint: '/api/clipboard',
    method: 'GET',
    parameters:     {
          "title": {
                "type": "string",
                "description": "Title for the clipboard item (auto-generated if not provided)",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Content to store (required)",
                "required": true
          },
          "contentType": {
                "type": "string",
                "description": "Content type (text, url, code) - auto-detected if not provided",
                "required": false
          },
          "tags": {
                "type": "array",
                "items": {
                      "type": "string"
                },
                "description": "Array of tags for organization",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team clipboard",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org clipboard",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/clipboard?${queryParams}`);
      if (!response.ok) throw new Error(`createClipboardItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_comment',
    description: 'Get a specific comment by ID',
    endpoint: '/api/comments/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Comment ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/comments/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`get_comment failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_comment',
    description: 'Update an existing comment',
    endpoint: '/api/comments/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Comment ID",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Updated comment content",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/comments/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`update_comment failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'delete_comment',
    description: 'Delete a comment by ID',
    endpoint: '/api/comments/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Comment ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/comments/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`delete_comment failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'list_comments',
    description: 'List comments for a specific resource',
    endpoint: '/api/comments',
    method: 'GET',
    parameters:     {
          "resource_type": {
                "type": "string",
                "description": "Resource type (project, task)",
                "required": true
          },
          "resource_id": {
                "type": "string",
                "description": "Resource ID",
                "required": true
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/comments?${queryParams}`);
      if (!response.ok) throw new Error(`list_comments failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'create_comment',
    description: 'Create a new comment on a resource',
    endpoint: '/api/comments',
    method: 'GET',
    parameters:     {
          "resource_type": {
                "type": "string",
                "description": "Resource type (project, task)",
                "required": true
          },
          "resource_id": {
                "type": "string",
                "description": "Resource ID",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Comment content",
                "required": true
          },
          "parent_comment_id": {
                "type": "string",
                "description": "Parent comment ID for threading",
                "required": false
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/comments?${queryParams}`);
      if (!response.ok) throw new Error(`create_comment failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'downloadFile',
    description: 'Download/serve a file by ID',
    endpoint: '/api/files/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "File ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team files",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org files",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/files/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`downloadFile failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteFile',
    description: 'Delete a file by ID',
    endpoint: '/api/files/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "File ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team files",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org files",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/files/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteFile failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'uploadFile',
    description: 'Upload a file and attach it to a resource',
    endpoint: '/api/files',
    method: 'GET',
    parameters:     {
          "file": {
                "type": "string",
                "description": "The file to upload (required)",
                "required": true
          },
          "resourceType": {
                "type": "string",
                "description": "Resource type ('task' or 'project')",
                "required": false
          },
          "resourceId": {
                "type": "string",
                "description": "Resource ID to attach file to",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team files",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org files",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/files?${queryParams}`);
      if (!response.ok) throw new Error(`uploadFile failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getFiles',
    description: 'Get files for a resource or user',
    endpoint: '/api/files',
    method: 'GET',
    parameters:     {
          "resourceType": {
                "type": "string",
                "description": "Resource type ('task' or 'project')",
                "required": false
          },
          "resourceId": {
                "type": "string",
                "description": "Resource ID to get files for",
                "required": false
          },
          "todoId": {
                "type": "string",
                "description": "Legacy support for task ID",
                "required": false
          },
          "projectId": {
                "type": "string",
                "description": "Legacy support for project ID",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team files",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org files",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/files?${queryParams}`);
      if (!response.ok) throw new Error(`getFiles failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getInvitationDetails',
    description: 'Get invitation details by token (for invitation acceptance page)',
    endpoint: '/api/invitations/[token]',
    method: 'GET',
    parameters:     {
          "token": {
                "type": "string",
                "description": "Invitation token (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/invitations/[token]?${queryParams}`);
      if (!response.ok) throw new Error(`getInvitationDetails failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'acceptInvitation',
    description: 'Accept a team invitation and join the team',
    endpoint: '/api/invitations/[token]',
    method: 'GET',
    parameters:     {
          "token": {
                "type": "string",
                "description": "Invitation token (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/invitations/[token]?${queryParams}`);
      if (!response.ok) throw new Error(`acceptInvitation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'rejectInvitation',
    description: 'Reject a team invitation',
    endpoint: '/api/invitations/[token]',
    method: 'GET',
    parameters:     {
          "token": {
                "type": "string",
                "description": "Invitation token (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/invitations/[token]?${queryParams}`);
      if (!response.ok) throw new Error(`rejectInvitation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'addMessageReaction',
    description: 'Add a reaction to a chat message',
    endpoint: '/api/messages/[id]/reactions',
    method: 'GET',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          },
          "emoji": {
                "type": "string",
                "description": "Reaction emoji (required)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/messages/[id]/reactions?${queryParams}`);
      if (!response.ok) throw new Error(`addMessageReaction failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getMessageReactions',
    description: 'Get reactions for a chat message',
    endpoint: '/api/messages/[id]/reactions',
    method: 'GET',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/messages/[id]/reactions?${queryParams}`);
      if (!response.ok) throw new Error(`getMessageReactions failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'editMessage',
    description: 'Edit a chat message',
    endpoint: '/api/messages/[id]',
    method: 'GET',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Updated message content (required)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/messages/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`editMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteMessage',
    description: 'Delete a chat message',
    endpoint: '/api/messages/[id]',
    method: 'GET',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/messages/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getMessage',
    description: 'Get a specific chat message by ID',
    endpoint: '/api/messages/[id]',
    method: 'GET',
    parameters:     {
          "messageId": {
                "type": "string",
                "description": "Message ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/messages/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getMessage failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'list_notes',
    description: 'List notes/updates for a specific resource',
    endpoint: '/api/notes',
    method: 'GET',
    parameters:     {
          "resource_type": {
                "type": "string",
                "description": "Resource type (project, task)",
                "required": true
          },
          "resource_id": {
                "type": "string",
                "description": "Resource ID",
                "required": true
          },
          "note_type": {
                "type": "string",
                "description": "Filter by note type (update, change, etc)",
                "required": false
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notes?${queryParams}`);
      if (!response.ok) throw new Error(`list_notes failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'create_note',
    description: 'Create a new note/update for a resource',
    endpoint: '/api/notes',
    method: 'GET',
    parameters:     {
          "resource_type": {
                "type": "string",
                "description": "Resource type (project, task)",
                "required": true
          },
          "resource_id": {
                "type": "string",
                "description": "Resource ID",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Note content",
                "required": true
          },
          "note_type": {
                "type": "string",
                "description": "Note type (update, change, etc)",
                "required": false
          },
          "metadata": {
                "type": "object",
                "description": "Optional metadata (old_value, new_value for changes)",
                "required": false
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notes?${queryParams}`);
      if (!response.ok) throw new Error(`create_note failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'markNotificationRead',
    description: 'Mark user notification as read',
    endpoint: '/api/notifications/[id]',
    method: 'PUT',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Notification ID",
                "required": true
          },
          "read": {
                "type": "boolean",
                "description": "Whether to mark as read (default: true)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notifications/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`markNotificationRead failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteNotification',
    description: 'Delete user notification',
    endpoint: '/api/notifications/[id]',
    method: 'PUT',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Notification ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notifications/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteNotification failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getUserNotifications',
    description: 'Get notifications for authenticated user',
    endpoint: '/api/notifications',
    method: 'GET',
    parameters:     {
          "unread": {
                "type": "boolean",
                "description": "Filter to unread notifications only",
                "required": false
          },
          "type": {
                "type": "string",
                "description": "Filter by notification type",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return (default: 50)",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org notifications",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notifications?${queryParams}`);
      if (!response.ok) throw new Error(`getUserNotifications failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createUserNotification',
    description: 'Create notification for user (internal API)',
    endpoint: '/api/notifications',
    method: 'GET',
    parameters:     {
          "userId": {
                "type": "string",
                "description": "Target user ID (required)",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "Notification title (required)",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Notification content (required)",
                "required": true
          },
          "notification_type": {
                "type": "string",
                "description": "Notification type (info, warning, error, success)",
                "required": false
          },
          "sender_user_id": {
                "type": "string",
                "description": "Sender user ID",
                "required": false
          },
          "resource_type": {
                "type": "string",
                "description": "Related resource type",
                "required": false
          },
          "resource_id": {
                "type": "string",
                "description": "Related resource ID",
                "required": false
          },
          "action_url": {
                "type": "string",
                "description": "Action URL for notification",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org notifications",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/notifications?${queryParams}`);
      if (!response.ok) throw new Error(`createUserNotification failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getOrganizationMember',
    description: 'Get specific organization member details',
    endpoint: '/api/organizations/[id]/members/[userId]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "userId": {
                "type": "string",
                "description": "User ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]/members/[userId]?${queryParams}`);
      if (!response.ok) throw new Error(`getOrganizationMember failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateOrganizationMember',
    description: 'Update organization member role or permissions',
    endpoint: '/api/organizations/[id]/members/[userId]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "userId": {
                "type": "string",
                "description": "User ID (from URL path)",
                "required": true
          },
          "role": {
                "type": "string",
                "description": "Updated role (owner, admin, member)",
                "required": false
          },
          "permissions": {
                "type": "object",
                "description": "Updated permissions object",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]/members/[userId]?${queryParams}`);
      if (!response.ok) throw new Error(`updateOrganizationMember failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'removeOrganizationMember',
    description: 'Remove member from organization',
    endpoint: '/api/organizations/[id]/members/[userId]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "userId": {
                "type": "string",
                "description": "User ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]/members/[userId]?${queryParams}`);
      if (!response.ok) throw new Error(`removeOrganizationMember failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getOrganizationMembers',
    description: 'Get organization members list',
    endpoint: '/api/organizations/[id]/members',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "role": {
                "type": "string",
                "description": "Filter by role (owner, admin, member)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Maximum number of members to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]/members?${queryParams}`);
      if (!response.ok) throw new Error(`getOrganizationMembers failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'addOrganizationMember',
    description: 'Add member to organization',
    endpoint: '/api/organizations/[id]/members',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "userId": {
                "type": "string",
                "description": "User ID to add as member (required)",
                "required": true
          },
          "role": {
                "type": "string",
                "description": "Member role (owner, admin, member) - defaults to member",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]/members?${queryParams}`);
      if (!response.ok) throw new Error(`addOrganizationMember failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getOrganization',
    description: 'Get organization by ID with membership info',
    endpoint: '/api/organizations/[id]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getOrganization failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateOrganization',
    description: 'Update organization details',
    endpoint: '/api/organizations/[id]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Updated organization name",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Updated description",
                "required": false
          },
          "settings": {
                "type": "object",
                "description": "Updated settings object",
                "required": false
          },
          "is_active": {
                "type": "boolean",
                "description": "Active status",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateOrganization failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteOrganization',
    description: 'Delete organization (soft delete)',
    endpoint: '/api/organizations/[id]',
    method: 'GET',
    parameters:     {
          "orgId": {
                "type": "string",
                "description": "Organization ID (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteOrganization failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getOrganizations',
    description: 'Get organizations for current user',
    endpoint: '/api/organizations',
    method: 'GET',
    parameters:     {
          "role": {
                "type": "string",
                "description": "Filter by user role (owner, admin, member)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Maximum number of organizations to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations?${queryParams}`);
      if (!response.ok) throw new Error(`getOrganizations failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createOrganization',
    description: 'Create new organization',
    endpoint: '/api/organizations',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Organization name (required)",
                "required": true
          },
          "slug": {
                "type": "string",
                "description": "URL-friendly slug (auto-generated if not provided)",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Organization description",
                "required": false
          },
          "settings": {
                "type": "object",
                "description": "Organization settings object",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/organizations?${queryParams}`);
      if (!response.ok) throw new Error(`createOrganization failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getProjectAnalytics',
    description: 'Get comprehensive analytics for a project',
    endpoint: '/api/projects/[id]/analytics',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Project ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team project",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org project",
                "required": false
          },
          "period": {
                "type": "string",
                "description": "Time period for analytics (week, month, quarter, year)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/[id]/analytics?${queryParams}`);
      if (!response.ok) throw new Error(`getProjectAnalytics failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getProject',
    description: 'Get a specific project by ID',
    endpoint: '/api/projects/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Project ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getProject failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateProject',
    description: 'Update a specific project',
    endpoint: '/api/projects/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Project ID",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Project name",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Project description",
                "required": false
          },
          "slug": {
                "type": "string",
                "description": "Project slug",
                "required": false
          },
          "color": {
                "type": "string",
                "description": "Project color",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Project status (active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Project priority (low, medium, high, urgent)",
                "required": false
          },
          "dueDate": {
                "type": "string",
                "description": "Project due date (ISO string)",
                "required": false
          },
          "methodology": {
                "type": "string",
                "description": "Project methodology",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateProject failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteProject',
    description: 'Delete a specific project',
    endpoint: '/api/projects/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Project ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteProject failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getProjectTasks',
    description: 'Get all tasks for a specific project',
    endpoint: '/api/projects/[id]/tasks',
    method: 'GET',
    parameters:     {
          "projectId": {
                "type": "string",
                "description": "Project ID (from URL path)",
                "required": true
          },
          "status": {
                "type": "string",
                "description": "Filter by task status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Filter by task priority (low, medium, high, urgent)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, title, due_date, priority)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/[id]/tasks?${queryParams}`);
      if (!response.ok) throw new Error(`getProjectTasks failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createProjectFromTemplate',
    description: 'Create a new project from a predefined template with tasks and dependencies',
    endpoint: '/api/projects/from-template',
    method: 'POST',
    parameters:     {
          "templateId": {
                "type": "string",
                "description": "Template identifier (web-app, mobile-app, ecommerce, marketing-campaign, etc.)",
                "required": true
          },
          "customizations": {
                "type": "object",
                "description": "Template customizations",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects/from-template?${queryParams}`);
      if (!response.ok) throw new Error(`createProjectFromTemplate failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getProjects',
    description: 'Get list of projects with filtering and sorting',
    endpoint: '/api/projects',
    method: 'GET',
    parameters:     {
          "status": {
                "type": "string",
                "description": "Filter by status (active, completed, archived)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, name)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects?${queryParams}`);
      if (!response.ok) throw new Error(`getProjects failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createProject',
    description: 'Create a new project',
    endpoint: '/api/projects',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Project name (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Project description",
                "required": false
          },
          "color": {
                "type": "string",
                "description": "Project color (hex)",
                "required": false
          },
          "methodology": {
                "type": "string",
                "description": "Project methodology (board, waterfall, custom)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Project priority (low, medium, high, urgent)",
                "required": false
          },
          "dueDate": {
                "type": "string",
                "description": "Project due date (ISO string)",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/projects?${queryParams}`);
      if (!response.ok) throw new Error(`createProject failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'universalSearch',
    description: 'Search across tasks, projects, and teams',
    endpoint: '/api/search',
    method: 'GET',
    parameters:     {
          "q": {
                "type": "string",
                "description": "Search query (required)",
                "required": true
          },
          "type": {
                "type": "string",
                "description": "Resource type to search ('tasks', 'projects', 'teams', or null for all)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return (default: 20)",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team-scoped search",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org-scoped search",
                "required": false
          },
          "advanced": {
                "type": "boolean",
                "description": "Whether to use advanced search with filters",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Filter by status (for advanced search)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Filter by priority (for advanced search)",
                "required": false
          },
          "dateFrom": {
                "type": "string",
                "description": "Filter by date from (ISO string)",
                "required": false
          },
          "dateTo": {
                "type": "string",
                "description": "Filter by date to (ISO string)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/search?${queryParams}`);
      if (!response.ok) throw new Error(`universalSearch failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_settings',
    description: 'Get user/team/org settings',
    endpoint: '/api/settings',
    method: 'GET',
    parameters:     {
          "context": {
                "type": "string",
                "description": "Context (user, team, org, system)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team settings",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org settings",
                "required": false
          },
          "key": {
                "type": "string",
                "description": "Specific setting key to retrieve",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/settings?${queryParams}`);
      if (!response.ok) throw new Error(`get_settings failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_settings',
    description: 'Update user/team/org settings',
    endpoint: '/api/settings',
    method: 'GET',
    parameters:     {
          "settings": {
                "type": "object",
                "description": "Settings object with key-value pairs",
                "required": true
          },
          "context": {
                "type": "string",
                "description": "Context (user, team, org)",
                "required": false
          },
          "team_id": {
                "type": "string",
                "description": "Team ID for team settings",
                "required": false
          },
          "org_id": {
                "type": "string",
                "description": "Organization ID for org settings",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/settings?${queryParams}`);
      if (!response.ok) throw new Error(`update_settings failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'add_support_reply',
    description: 'Add a reply to a support ticket',
    endpoint: '/api/support/[id]/replies',
    method: 'POST',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Support ticket ID",
                "required": true
          },
          "content": {
                "type": "string",
                "description": "Reply content",
                "required": true
          },
          "is_internal": {
                "type": "boolean",
                "description": "Whether this is an internal admin note",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/support/[id]/replies?${queryParams}`);
      if (!response.ok) throw new Error(`add_support_reply failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_support_ticket',
    description: 'Get a specific support ticket by ID',
    endpoint: '/api/support/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Support ticket ID",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/support/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`get_support_ticket failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_support_ticket',
    description: 'Update a support ticket',
    endpoint: '/api/support/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Support ticket ID",
                "required": true
          },
          "subject": {
                "type": "string",
                "description": "Updated subject",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Updated description",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Updated status",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Updated priority",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/support/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`update_support_ticket failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'list_support_tickets',
    description: 'List support tickets for the current user',
    endpoint: '/api/support',
    method: 'GET',
    parameters:     {
          "status": {
                "type": "string",
                "description": "Filter by status (open, in_progress, resolved, closed)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Filter by priority (low, medium, high, urgent)",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "Filter by category",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/support?${queryParams}`);
      if (!response.ok) throw new Error(`list_support_tickets failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'create_support_ticket',
    description: 'Create a new support ticket',
    endpoint: '/api/support',
    method: 'GET',
    parameters:     {
          "subject": {
                "type": "string",
                "description": "Ticket subject",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Ticket description",
                "required": true
          },
          "priority": {
                "type": "string",
                "description": "Ticket priority (low, medium, high, urgent)",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "Ticket category",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/support?${queryParams}`);
      if (!response.ok) throw new Error(`create_support_ticket failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getSwotAnalysis',
    description: 'Get SWOT analysis items for a project or task',
    endpoint: '/api/swot',
    method: 'GET',
    parameters:     {
          "resourceType": {
                "type": "string",
                "description": "Type: project or task",
                "required": false
          },
          "resourceId": {
                "type": "string",
                "description": "ID of the resource",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "SWOT category: strength, weakness, opportunity, threat",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/swot?${queryParams}`);
      if (!response.ok) throw new Error(`getSwotAnalysis failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createSwotAnalysis',
    description: 'Create SWOT analysis for projects and tasks - 4-square strategic planning',
    endpoint: '/api/swot',
    method: 'GET',
    parameters:     {
          "resourceType": {
                "type": "string",
                "description": "Type: project or task (required)",
                "required": true
          },
          "resourceId": {
                "type": "string",
                "description": "ID of the resource (required)",
                "required": true
          },
          "category": {
                "type": "string",
                "description": "SWOT category: strength, weakness, opportunity, threat (required)",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "SWOT item title (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "SWOT item description (required)",
                "required": true
          },
          "details": {
                "type": "string",
                "description": "Additional details/context",
                "required": false
          },
          "impactLevel": {
                "type": "string",
                "description": "Impact level: low, medium, high",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org projects",
                "required": false
          },
          "swotData": {
                "type": "object",
                "description": "Bulk SWOT data from AI analysis",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/swot?${queryParams}`);
      if (!response.ok) throw new Error(`createSwotAnalysis failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateSwotItem',
    description: 'Update a SWOT analysis item',
    endpoint: '/api/swot',
    method: 'GET',
    parameters:     {
          "swotId": {
                "type": "string",
                "description": "SWOT item ID (required)",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "Updated title",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Updated description",
                "required": false
          },
          "details": {
                "type": "string",
                "description": "Updated details",
                "required": false
          },
          "impactLevel": {
                "type": "string",
                "description": "Updated impact level",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Updated status",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/swot?${queryParams}`);
      if (!response.ok) throw new Error(`updateSwotItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteSwotItem',
    description: 'Delete a SWOT analysis item',
    endpoint: '/api/swot',
    method: 'GET',
    parameters:     {
          "swotId": {
                "type": "string",
                "description": "SWOT item ID (required)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team context",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org context",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/swot?${queryParams}`);
      if (!response.ok) throw new Error(`deleteSwotItem failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_system_config',
    description: 'Get system configuration values',
    endpoint: '/api/system-config',
    method: 'GET',
    parameters:     {
          "key": {
                "type": "string",
                "description": "Specific config key to retrieve",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "Filter by config category",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/system-config?${queryParams}`);
      if (!response.ok) throw new Error(`get_system_config failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_system_config',
    description: 'Update system configuration (admin only)',
    endpoint: '/api/system-config',
    method: 'GET',
    parameters:     {
          "key": {
                "type": "string",
                "description": "Configuration key",
                "required": true
          },
          "value": {
                "type": "string",
                "description": "Configuration value",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Configuration description",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/system-config?${queryParams}`);
      if (!response.ok) throw new Error(`update_system_config failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'removeTaskDependency',
    description: 'Remove a task dependency (unblock a task)',
    endpoint: '/api/tasks/[id]/dependencies/[dependencyId]',
    method: 'DELETE',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Task ID (from URL path)",
                "required": true
          },
          "dependencyId": {
                "type": "string",
                "description": "Dependency ID to remove (from URL path)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/dependencies/[dependencyId]?${queryParams}`);
      if (!response.ok) throw new Error(`removeTaskDependency failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTaskDependencies',
    description: 'Get task dependencies and blocking relationships',
    endpoint: '/api/tasks/[id]/dependencies',
    method: 'GET',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Task ID (from URL path)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/dependencies?${queryParams}`);
      if (!response.ok) throw new Error(`getTaskDependencies failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createTaskDependency',
    description: 'Add a new task dependency (blocking relationship)',
    endpoint: '/api/tasks/[id]/dependencies',
    method: 'GET',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Blocking task ID (from URL path)",
                "required": true
          },
          "dependsOnTaskId": {
                "type": "string",
                "description": "Task ID that will be blocked",
                "required": true
          },
          "type": {
                "type": "string",
                "description": "Dependency type (default: 'blocks')",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/dependencies?${queryParams}`);
      if (!response.ok) throw new Error(`createTaskDependency failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTaskHierarchy',
    description: 'Get complete task hierarchy (task with all descendants)',
    endpoint: '/api/tasks/[id]/hierarchy',
    method: 'GET',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Task ID (from URL path)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          },
          "maxDepth": {
                "type": "number",
                "description": "Maximum depth of hierarchy to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/hierarchy?${queryParams}`);
      if (!response.ok) throw new Error(`getTaskHierarchy failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateTaskPosition',
    description: 'Update task position in hierarchy (reorder tasks)',
    endpoint: '/api/tasks/[id]/position',
    method: 'GET',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Task ID (from URL path)",
                "required": true
          },
          "position": {
                "type": "number",
                "description": "New position (0-based index)",
                "required": true
          },
          "newParentId": {
                "type": "string",
                "description": "New parent task ID (for moving to different parent)",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/position?${queryParams}`);
      if (!response.ok) throw new Error(`updateTaskPosition failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTask',
    description: 'Get a specific task by ID',
    endpoint: '/api/tasks/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Task ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`getTask failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'updateTask',
    description: 'Update a specific task',
    endpoint: '/api/tasks/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Task ID",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "Task title",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Task description",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Task status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Task priority (low, medium, high, urgent)",
                "required": false
          },
          "dueDate": {
                "type": "string",
                "description": "Task due date (ISO string)",
                "required": false
          },
          "estimatedHours": {
                "type": "number",
                "description": "Estimated hours",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Hourly rate",
                "required": false
          },
          "trackTime": {
                "type": "boolean",
                "description": "Whether to track time",
                "required": false
          },
          "tags": {
                "type": "array",
                "description": "Task tags",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`updateTask failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'deleteTask',
    description: 'Delete a specific task',
    endpoint: '/api/tasks/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Task ID",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`deleteTask failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getSubtasks',
    description: 'Get direct child tasks (subtasks) of a parent task',
    endpoint: '/api/tasks/[id]/subtasks',
    method: 'GET',
    parameters:     {
          "taskId": {
                "type": "string",
                "description": "Parent task ID (from URL path)",
                "required": true
          },
          "status": {
                "type": "string",
                "description": "Filter by status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Filter by priority (low, medium, high, urgent)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, title, due_date, position)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Maximum number of subtasks to return",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/subtasks?${queryParams}`);
      if (!response.ok) throw new Error(`getSubtasks failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createSubtask',
    description: 'Create a new subtask under a parent task',
    endpoint: '/api/tasks/[id]/subtasks',
    method: 'GET',
    parameters:     {
          "parentId": {
                "type": "string",
                "description": "Parent task ID (from URL path)",
                "required": true
          },
          "title": {
                "type": "string",
                "description": "Subtask title (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Subtask description",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Task status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Task priority (low, medium, high, urgent)",
                "required": false
          },
          "dueDate": {
                "type": "string",
                "description": "Task due date (ISO string)",
                "required": false
          },
          "estimatedHours": {
                "type": "number",
                "description": "Estimated hours to complete",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Hourly rate for billing",
                "required": false
          },
          "trackTime": {
                "type": "boolean",
                "description": "Whether to track time for this task",
                "required": false
          },
          "tags": {
                "type": "array",
                "items": {
                      "type": "string"
                },
                "description": "Task tags",
                "required": false
          },
          "position": {
                "type": "number",
                "description": "Position in subtask list",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks/[id]/subtasks?${queryParams}`);
      if (!response.ok) throw new Error(`createSubtask failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTasks',
    description: 'Get tasks for the authenticated user',
    endpoint: '/api/tasks',
    method: 'GET',
    parameters:     {
          "projectId": {
                "type": "string",
                "description": "Filter by project ID",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Filter by status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Filter by priority (low, medium, high, urgent)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, title, due_date)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks?${queryParams}`);
      if (!response.ok) throw new Error(`getTasks failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createTask',
    description: 'Create a new task',
    endpoint: '/api/tasks',
    method: 'GET',
    parameters:     {
          "title": {
                "type": "string",
                "description": "Task title (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Task description",
                "required": false
          },
          "projectId": {
                "type": "string",
                "description": "Project ID to assign task to",
                "required": false
          },
          "parentId": {
                "type": "string",
                "description": "Parent task ID for subtasks",
                "required": false
          },
          "status": {
                "type": "string",
                "description": "Task status (pending, active, completed, archived)",
                "required": false
          },
          "priority": {
                "type": "string",
                "description": "Task priority (low, medium, high, urgent)",
                "required": false
          },
          "dueDate": {
                "type": "string",
                "description": "Task due date (ISO string)",
                "required": false
          },
          "estimatedHours": {
                "type": "number",
                "description": "Estimated hours to complete",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Hourly rate for billing",
                "required": false
          },
          "trackTime": {
                "type": "boolean",
                "description": "Whether to track time for this task",
                "required": false
          },
          "tags": {
                "type": "array",
                "items": {
                      "type": "string"
                },
                "description": "Task tags",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team tasks",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org tasks",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tasks?${queryParams}`);
      if (!response.ok) throw new Error(`createTask failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTeamChannels',
    description: 'Get chat channels for a team',
    endpoint: '/api/teams/[slug]/channels',
    method: 'GET',
    parameters:     {
          "slug": {
                "type": "string",
                "description": "Team slug (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams/[slug]/channels?${queryParams}`);
      if (!response.ok) throw new Error(`getTeamChannels failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createTeamChannel',
    description: 'Create a new chat channel for a team',
    endpoint: '/api/teams/[slug]/channels',
    method: 'GET',
    parameters:     {
          "slug": {
                "type": "string",
                "description": "Team slug (from URL path)",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Channel name (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Channel description",
                "required": false
          },
          "isPrivate": {
                "type": "boolean",
                "description": "Whether channel is private (default: false)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams/[slug]/channels?${queryParams}`);
      if (!response.ok) throw new Error(`createTeamChannel failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTeamInvitations',
    description: 'Get pending invitations for a team (admin/owner only)',
    endpoint: '/api/teams/[slug]/invitations',
    method: 'GET',
    parameters:     {
          "slug": {
                "type": "string",
                "description": "Team slug (from URL path)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams/[slug]/invitations?${queryParams}`);
      if (!response.ok) throw new Error(`getTeamInvitations failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'sendTeamInvitation',
    description: 'Send invitation to join a team',
    endpoint: '/api/teams/[slug]/invitations',
    method: 'GET',
    parameters:     {
          "slug": {
                "type": "string",
                "description": "Team slug (from URL path)",
                "required": true
          },
          "email": {
                "type": "string",
                "description": "Email address to invite (required)",
                "required": true
          },
          "role": {
                "type": "string",
                "description": "Member role (member, admin) - default: member",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams/[slug]/invitations?${queryParams}`);
      if (!response.ok) throw new Error(`sendTeamInvitation failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTeams',
    description: 'Get teams for authenticated user (personal teams and memberships)',
    endpoint: '/api/teams',
    method: 'GET',
    parameters:     {
          "type": {
                "type": "string",
                "description": "Filter by type ('personal' for owned teams, 'memberships' for joined teams)",
                "required": false
          },
          "orderBy": {
                "type": "string",
                "description": "Sort by field (created_at, updated_at, name)",
                "required": false
          },
          "direction": {
                "type": "string",
                "description": "Sort direction (asc, desc)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams?${queryParams}`);
      if (!response.ok) throw new Error(`getTeams failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createTeam',
    description: 'Create a new personal team',
    endpoint: '/api/teams',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Team name (required)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Team description",
                "required": false
          },
          "slug": {
                "type": "string",
                "description": "Team slug (required, must be unique)",
                "required": true
          },
          "isPublic": {
                "type": "boolean",
                "description": "Whether team is public",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/teams?${queryParams}`);
      if (!response.ok) throw new Error(`createTeam failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_configuration_template',
    description: 'Get detailed information about a specific configuration template',
    endpoint: '/api/templates/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Template ID (UUID)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`get_configuration_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'update_configuration_template',
    description: 'Update an existing configuration template (creator only)',
    endpoint: '/api/templates/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Template ID (UUID)",
                "required": true
          },
          "name": {
                "type": "string",
                "description": "Updated template name",
                "required": false
          },
          "config_json": {
                "type": "object",
                "description": "Updated JSON configuration object",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Updated description",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "Updated category",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`update_configuration_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'delete_configuration_template',
    description: 'Delete a configuration template (creator only)',
    endpoint: '/api/templates/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Template ID (UUID)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`delete_configuration_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'clone_configuration_template',
    description: 'Create a copy of an existing template with optional modifications',
    endpoint: '/api/templates/[id]',
    method: 'GET',
    parameters:     {
          "id": {
                "type": "string",
                "description": "Source template ID (UUID)",
                "required": true
          },
          "newName": {
                "type": "string",
                "description": "Name for cloned template (defaults to \"OriginalName (Copy)\")",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/[id]?${queryParams}`);
      if (!response.ok) throw new Error(`clone_configuration_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'apply_template_to_project',
    description: 'Apply a configuration template to a project with safety controls',
    endpoint: '/api/templates/apply',
    method: 'POST',
    parameters:     {
          "templateId": {
                "type": "string",
                "description": "Template ID (UUID) to apply",
                "required": true
          },
          "projectId": {
                "type": "string",
                "description": "Target project ID (UUID)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team context ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization context ID for org projects",
                "required": false
          },
          "safeOnly": {
                "type": "boolean",
                "description": "Only apply safe changes (UI/display settings), ignore breaking changes",
                "required": false
          },
          "forceApply": {
                "type": "boolean",
                "description": "Apply all changes including breaking ones (requires statusMapping if tasks affected)",
                "required": false
          },
          "statusMapping": {
                "type": "object",
                "description": "Map old task statuses to new ones (e.g., {\"old_status\": \"new_status\"})",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/apply?${queryParams}`);
      if (!response.ok) throw new Error(`apply_template_to_project failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_popular_templates',
    description: 'Get most-used configuration templates by type for template discovery',
    endpoint: '/api/templates/popular',
    method: 'GET',
    parameters:     {
          "type": {
                "type": "string",
                "description": "Template type (board_config, waterfall_config, etc.)",
                "required": true
          },
          "limit": {
                "type": "number",
                "description": "Maximum number of popular templates to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/popular?${queryParams}`);
      if (!response.ok) throw new Error(`get_popular_templates failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'preview_template_impact',
    description: 'Preview the impact of applying a template to a project before confirmation',
    endpoint: '/api/templates/preview-impact',
    method: 'POST',
    parameters:     {
          "templateId": {
                "type": "string",
                "description": "Template ID (UUID) to preview",
                "required": true
          },
          "projectId": {
                "type": "string",
                "description": "Target project ID (UUID)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team context ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization context ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/preview-impact?${queryParams}`);
      if (!response.ok) throw new Error(`preview_template_impact failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'reset_project_to_template',
    description: 'Reset project configuration to a system template (tada-hybrid, kanban, scrum)',
    endpoint: '/api/templates/reset/[templateName]',
    method: 'POST',
    parameters:     {
          "templateName": {
                "type": "string",
                "description": "System template name (tada-hybrid, kanban, scrum, simple)",
                "required": true
          },
          "projectId": {
                "type": "string",
                "description": "Target project ID (UUID)",
                "required": true
          },
          "teamId": {
                "type": "string",
                "description": "Team context ID for team projects",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization context ID for org projects",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates/reset/[templateName]?${queryParams}`);
      if (!response.ok) throw new Error(`reset_project_to_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'browse_configuration_templates',
    description: 'Browse available configuration templates by type with filtering options',
    endpoint: '/api/templates',
    method: 'GET',
    parameters:     {
          "type": {
                "type": "string",
                "description": "Template type (board_config, waterfall_config, notification_config, etc.)",
                "required": true
          },
          "category": {
                "type": "string",
                "description": "Filter by category (system, user, ai_generated, shared)",
                "required": false
          },
          "includeUsage": {
                "type": "boolean",
                "description": "Include usage statistics in response",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Maximum number of templates to return",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates?${queryParams}`);
      if (!response.ok) throw new Error(`browse_configuration_templates failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'create_configuration_template',
    description: 'Create a new configuration template from current project settings',
    endpoint: '/api/templates',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Template name (e.g., \"Marketing Kanban\", \"Dev Team Scrum\")",
                "required": true
          },
          "type": {
                "type": "string",
                "description": "Template type (board_config, waterfall_config, notification_config, etc.)",
                "required": true
          },
          "config_json": {
                "type": "object",
                "description": "JSON configuration object containing workflow settings",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Optional description explaining template purpose",
                "required": false
          },
          "category": {
                "type": "string",
                "description": "Template category (user, ai_generated, shared)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/templates?${queryParams}`);
      if (!response.ok) throw new Error(`create_configuration_template failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getTimeSessions',
    description: 'Get time sessions for user with filtering options',
    endpoint: '/api/time',
    method: 'GET',
    parameters:     {
          "todoId": {
                "type": "string",
                "description": "Filter by task ID",
                "required": false
          },
          "projectId": {
                "type": "string",
                "description": "Filter by project ID",
                "required": false
          },
          "startDate": {
                "type": "string",
                "description": "Filter by start date",
                "required": false
          },
          "endDate": {
                "type": "string",
                "description": "Filter by end date",
                "required": false
          },
          "limit": {
                "type": "number",
                "description": "Max results to return",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team time tracking",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org time tracking",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/time?${queryParams}`);
      if (!response.ok) throw new Error(`getTimeSessions failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createTimeSession',
    description: 'Create a new time session (manual entry)',
    endpoint: '/api/time',
    method: 'GET',
    parameters:     {
          "todoId": {
                "type": "string",
                "description": "Task ID for the time session (required if no projectId)",
                "required": true
          },
          "projectId": {
                "type": "string",
                "description": "Project ID for general time tracking",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Description of work performed",
                "required": true
          },
          "startTime": {
                "type": "string",
                "description": "ISO start time (required)",
                "required": true
          },
          "endTime": {
                "type": "string",
                "description": "ISO end time (required)",
                "required": true
          },
          "hourlyRate": {
                "type": "number",
                "description": "Hourly rate for billing",
                "required": false
          },
          "billable": {
                "type": "boolean",
                "description": "Whether session is billable (default: true)",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team time tracking",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org time tracking",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/time?${queryParams}`);
      if (!response.ok) throw new Error(`createTimeSession failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getRunningTimer',
    description: 'Get running timer for user',
    endpoint: '/api/time/timer',
    method: 'GET',
    parameters:     {
          "teamId": {
                "type": "string",
                "description": "Team ID for team timer",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org timer",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/time/timer?${queryParams}`);
      if (!response.ok) throw new Error(`getRunningTimer failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'startTimer',
    description: 'Start a new timer for a task',
    endpoint: '/api/time/timer',
    method: 'GET',
    parameters:     {
          "todoId": {
                "type": "string",
                "description": "Task ID to start timer for (required)",
                "required": true
          },
          "projectId": {
                "type": "string",
                "description": "Project ID for context",
                "required": false
          },
          "description": {
                "type": "string",
                "description": "Description of work",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Hourly rate for billing",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team timer",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org timer",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/time/timer?${queryParams}`);
      if (!response.ok) throw new Error(`startTimer failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'stopTimer',
    description: 'Stop running timer for a task',
    endpoint: '/api/time/timer',
    method: 'GET',
    parameters:     {
          "todoId": {
                "type": "string",
                "description": "Task ID to stop timer for (required via query param)",
                "required": true
          },
          "description": {
                "type": "string",
                "description": "Final description for the session",
                "required": false
          },
          "hourlyRate": {
                "type": "number",
                "description": "Final hourly rate for the session",
                "required": false
          },
          "teamId": {
                "type": "string",
                "description": "Team ID for team timer",
                "required": false
          },
          "orgId": {
                "type": "string",
                "description": "Organization ID for org timer",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/time/timer?${queryParams}`);
      if (!response.ok) throw new Error(`stopTimer failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_tools_for_category',
    description: 'Get all tools for a specific category',
    endpoint: '/api/tools/[category]',
    method: 'GET',
    parameters:     {
          "category": {
                "type": "string",
                "description": "Tool category name",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tools/[category]?${queryParams}`);
      if (!response.ok) throw new Error(`get_tools_for_category failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_available_tool_categories',
    description: 'Get list of available tool categories',
    endpoint: '/api/tools',
    method: 'GET',
    parameters: {},
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tools?${queryParams}`);
      if (!response.ok) throw new Error(`get_available_tool_categories failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'get_ui_tools_for_route',
    description: 'Get UI/ARIA tools available for a specific route',
    endpoint: '/api/tools/ui/[...route]',
    method: 'GET',
    parameters:     {
          "route": {
                "type": "string",
                "description": "Route path (e.g., dashboard, projects)",
                "required": true
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/tools/ui/[...route]?${queryParams}`);
      if (!response.ok) throw new Error(`get_ui_tools_for_route failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'getWebhooks',
    description: 'Get webhooks for authenticated user',
    endpoint: '/api/webhooks',
    method: 'GET',
    parameters:     {
          "type": {
                "type": "string",
                "description": "Filter by type (incoming, outgoing)",
                "required": false
          },
          "isActive": {
                "type": "boolean",
                "description": "Filter by active status",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/webhooks?${queryParams}`);
      if (!response.ok) throw new Error(`getWebhooks failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  },
  {
    name: 'createWebhook',
    description: 'Create a new webhook',
    endpoint: '/api/webhooks',
    method: 'GET',
    parameters:     {
          "name": {
                "type": "string",
                "description": "Webhook name (required)",
                "required": true
          },
          "webhook_type": {
                "type": "string",
                "description": "Webhook type: 'incoming' or 'outgoing' (required)",
                "required": true
          },
          "url": {
                "type": "string",
                "description": "Webhook URL (required for outgoing webhooks)",
                "required": false
          },
          "events": {
                "type": "array",
                "description": "Events to listen for (array of strings)",
                "required": false
          },
          "config": {
                "type": "object",
                "description": "Webhook configuration (headers, etc.)",
                "required": false
          },
          "is_active": {
                "type": "boolean",
                "description": "Whether webhook is active (default: true)",
                "required": false
          }
    },
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(`/api/webhooks?${queryParams}`);
      if (!response.ok) throw new Error(`createWebhook failed: ${response.status}`);
      
      const data = await response.json();
      return data;
    }
  }
];