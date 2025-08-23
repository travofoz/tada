/**
 * JSON Exporter - Convert data structures to LLM-friendly JSON format
 * Perfect for AI processing and webhooks!
 */

export class JSONExporter {
  
  /**
   * Export clipboard items to structured JSON
   */
  static exportClipboard(items) {
    return {
      export_type: 'clipboard',
      exported_at: new Date().toISOString(),
      metadata: {
        total_items: items.length,
        content_types: [...new Set(items.map(i => i.content_type))],
        total_usage: items.reduce((sum, i) => sum + (i.usage_count || 0), 0)
      },
      items: items.map(item => ({
        id: item.id,
        title: item.title || 'Untitled',
        content: item.content,
        content_type: item.content_type,
        tags: Array.isArray(item.tags) ? item.tags : [],
        is_favorite: Boolean(item.is_favorite),
        usage_count: item.usage_count || 0,
        last_used_at: item.last_used_at,
        created_at: item.created_at,
        updated_at: item.updated_at
      }))
    };
  }

  /**
   * Export tasks to JSON with rich metadata for LLMs
   */
  static exportTasks(tasks) {
    const completed = tasks.filter(t => t.completed);
    const pending = tasks.filter(t => !t.completed);
    const categories = [...new Set(tasks.map(t => t.category).filter(Boolean))];
    
    return {
      export_type: 'tasks',
      exported_at: new Date().toISOString(),
      metadata: {
        total_tasks: tasks.length,
        completed_count: completed.length,
        pending_count: pending.length,
        completion_rate: tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0,
        categories: categories,
        has_due_dates: tasks.some(t => t.due_date)
      },
      tasks: {
        pending: pending.map(this.formatTaskForLLM),
        completed: completed.map(this.formatTaskForLLM)
      }
    };
  }

  /**
   * Format task for LLM consumption
   */
  static formatTaskForLLM(task) {
    const daysUntilDue = task.due_date ? 
      Math.ceil((new Date(task.due_date) - new Date()) / (1000 * 60 * 60 * 24)) : null;
    
    return {
      id: task.id,
      title: task.title,
      description: task.description || null,
      category: task.category || 'uncategorized',
      priority: task.priority || 'medium',
      status: task.completed ? 'completed' : 'pending',
      due_date: task.due_date,
      days_until_due: daysUntilDue,
      is_overdue: daysUntilDue !== null && daysUntilDue < 0,
      created_at: task.created_at,
      completed_at: task.completed_at || null,
      time_to_complete: task.completed_at && task.created_at ? 
        new Date(task.completed_at) - new Date(task.created_at) : null
    };
  }

  /**
   * Export team data with full context for LLM analysis
   */
  static exportTeam(team, members, channels, projects, activities) {
    return {
      export_type: 'team',
      exported_at: new Date().toISOString(),
      team: {
        id: team.id,
        name: team.name,
        slug: team.slug,
        description: team.description,
        created_at: team.created_at,
        member_count: members?.length || 0,
        channel_count: channels?.length || 0,
        project_count: projects?.length || 0
      },
      members: members?.map(member => ({
        id: member.user_id,
        name: member.name,
        email: member.email,
        role: member.role,
        status: member.status,
        joined_at: member.joined_at,
        permissions: this.getRolePermissions(member.role)
      })) || [],
      channels: channels?.map(channel => ({
        id: channel.id,
        name: channel.name,
        type: channel.type,
        description: channel.description,
        created_at: channel.created_at,
        is_private: channel.type === 'private',
        is_announcement_only: channel.type === 'announcement'
      })) || [],
      projects: projects?.map(project => ({
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        owner_name: project.owner_name,
        created_at: project.created_at,
        updated_at: project.updated_at
      })) || [],
      recent_activity: activities?.slice(0, 20).map(activity => ({
        actor: activity.actor_user_name,
        action: activity.action_type,
        resource: activity.resource_type,
        resource_name: activity.resource_name,
        timestamp: activity.created_at,
        context: this.getActivityContext(activity)
      })) || []
    };
  }

  /**
   * Export chat messages with conversation analysis
   */
  static exportChat(team, channels, messages) {
    const messagesByChannel = messages.reduce((acc, msg) => {
      if (!acc[msg.channel_id]) acc[msg.channel_id] = [];
      acc[msg.channel_id].push(msg);
      return acc;
    }, {});

    return {
      export_type: 'chat',
      exported_at: new Date().toISOString(),
      team: {
        name: team.name,
        slug: team.slug
      },
      conversation_analysis: {
        total_messages: messages.length,
        channels_with_activity: Object.keys(messagesByChannel).length,
        most_active_users: this.getMostActiveUsers(messages),
        message_frequency: this.getMessageFrequency(messages),
        sentiment_indicators: this.getSentimentIndicators(messages)
      },
      channels: channels.map(channel => ({
        id: channel.id,
        name: channel.name,
        type: channel.type,
        description: channel.description,
        message_count: messagesByChannel[channel.id]?.length || 0,
        messages: messagesByChannel[channel.id]?.map(msg => ({
          id: msg.id,
          user: msg.user_name,
          content: msg.content,
          timestamp: msg.created_at,
          edited: Boolean(msg.edited_at),
          reactions: msg.reactions || [],
          message_type: msg.message_type || 'text'
        })) || []
      }))
    };
  }

  /**
   * Export activity feed with timeline analysis
   */
  static exportActivity(activities) {
    const activityByType = activities.reduce((acc, activity) => {
      if (!acc[activity.action_type]) acc[activity.action_type] = 0;
      acc[activity.action_type]++;
      return acc;
    }, {});

    const activityByUser = activities.reduce((acc, activity) => {
      if (!acc[activity.actor_user_name]) acc[activity.actor_user_name] = 0;
      acc[activity.actor_user_name]++;
      return acc;
    }, {});

    return {
      export_type: 'activity',
      exported_at: new Date().toISOString(),
      summary: {
        total_activities: activities.length,
        unique_users: Object.keys(activityByUser).length,
        activity_types: Object.keys(activityByType),
        most_active_user: Object.entries(activityByUser).sort((a, b) => b[1] - a[1])[0]?.[0],
        most_common_action: Object.entries(activityByType).sort((a, b) => b[1] - a[1])[0]?.[0]
      },
      timeline: activities.map(activity => ({
        timestamp: activity.created_at,
        actor: activity.actor_user_name,
        action: activity.action_type,
        resource: activity.resource_type,
        resource_name: activity.resource_name,
        team: activity.team_name,
        context: activity.metadata
      })),
      analytics: {
        activity_by_type: activityByType,
        activity_by_user: activityByUser,
        daily_activity: this.getDailyActivity(activities)
      }
    };
  }

  /**
   * Helper methods for analysis
   */
  static getRolePermissions(role) {
    const permissions = {
      owner: ['read', 'write', 'delete', 'manage_members', 'manage_channels', 'manage_settings'],
      admin: ['read', 'write', 'delete', 'manage_channels'],
      member: ['read', 'write']
    };
    return permissions[role] || permissions.member;
  }

  static getActivityContext(activity) {
    const contexts = {
      created: 'new item created',
      updated: 'existing item modified',
      completed: 'task finished',
      deleted: 'item removed'
    };
    return contexts[activity.action_type] || 'activity occurred';
  }

  static getMostActiveUsers(messages) {
    const userCounts = messages.reduce((acc, msg) => {
      if (!acc[msg.user_name]) acc[msg.user_name] = 0;
      acc[msg.user_name]++;
      return acc;
    }, {});
    
    return Object.entries(userCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([user, count]) => ({ user, message_count: count }));
  }

  static getMessageFrequency(messages) {
    const now = new Date();
    const last24h = messages.filter(m => (now - new Date(m.created_at)) < 24 * 60 * 60 * 1000);
    const last7d = messages.filter(m => (now - new Date(m.created_at)) < 7 * 24 * 60 * 60 * 1000);
    
    return {
      last_24_hours: last24h.length,
      last_7_days: last7d.length,
      total: messages.length
    };
  }

  static getSentimentIndicators(messages) {
    const positiveEmojis = ['👍', '❤️', '🎉', '🚀', '✨', '💪', '🔥'];
    const negativeEmojis = ['👎', '😞', '😢', '😡', '💔'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    
    messages.forEach(msg => {
      positiveEmojis.forEach(emoji => {
        positiveCount += (msg.content.match(new RegExp(emoji, 'g')) || []).length;
      });
      negativeEmojis.forEach(emoji => {
        negativeCount += (msg.content.match(new RegExp(emoji, 'g')) || []).length;
      });
    });
    
    return {
      positive_indicators: positiveCount,
      negative_indicators: negativeCount,
      sentiment_ratio: positiveCount + negativeCount > 0 ? 
        positiveCount / (positiveCount + negativeCount) : 0.5
    };
  }

  static getDailyActivity(activities) {
    const dailyActivity = activities.reduce((acc, activity) => {
      const date = new Date(activity.created_at).toDateString();
      if (!acc[date]) acc[date] = 0;
      acc[date]++;
      return acc;
    }, {});
    
    return Object.entries(dailyActivity)
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([date, count]) => ({ date, activity_count: count }));
  }

  /**
   * Create webhook-ready payload
   */
  static createWebhookPayload(data, eventType, metadata = {}) {
    return {
      event_type: eventType,
      timestamp: new Date().toISOString(),
      webhook_version: '1.0',
      metadata: {
        source: 'tada-app',
        environment: process.env.NODE_ENV || 'development',
        ...metadata
      },
      data: data
    };
  }

  /**
   * Pretty print JSON for human readability
   */
  static prettyPrint(data) {
    return JSON.stringify(data, null, 2);
  }

  /**
   * Compact JSON for API responses
   */
  static compact(data) {
    return JSON.stringify(data);
  }
}

export default JSONExporter;