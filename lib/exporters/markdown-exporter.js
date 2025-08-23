/**
 * Markdown Exporter - Convert any data structure to markdown
 * This will be crucial for conflict resolution in offline mode!
 */

export class MarkdownExporter {
  
  /**
   * Export clipboard items to markdown
   */
  static exportClipboard(items) {
    let markdown = '# Cloud Clipboard Export\n\n';
    markdown += `*Exported on: ${new Date().toISOString()}*\n\n`;
    
    // Group by content type
    const grouped = items.reduce((acc, item) => {
      if (!acc[item.content_type]) acc[item.content_type] = [];
      acc[item.content_type].push(item);
      return acc;
    }, {});

    for (const [type, typeItems] of Object.entries(grouped)) {
      markdown += `## ${type.charAt(0).toUpperCase() + type.slice(1)} Items\n\n`;
      
      for (const item of typeItems) {
        markdown += `### ${item.title || 'Untitled'}\n\n`;
        
        if (item.tags?.length > 0) {
          markdown += `**Tags:** ${item.tags.map(tag => `\`${tag}\``).join(', ')}\n\n`;
        }
        
        if (item.content_type === 'code') {
          markdown += '```\n';
          markdown += item.content + '\n';
          markdown += '```\n\n';
        } else if (item.content_type === 'url') {
          markdown += `[${item.title || 'Link'}](${item.content})\n\n`;
        } else {
          markdown += item.content + '\n\n';
        }
        
        if (item.usage_count > 0) {
          markdown += `*Used ${item.usage_count} times*\n\n`;
        }
        
        markdown += '---\n\n';
      }
    }
    
    return markdown;
  }

  /**
   * Export team chat messages to markdown
   */
  static exportChat(team, channels, messages) {
    let markdown = `# ${team.name} - Chat Export\n\n`;
    markdown += `*Exported on: ${new Date().toISOString()}*\n\n`;
    markdown += `**Team:** ${team.name} (${team.slug})\n\n`;
    
    if (team.description) {
      markdown += `**Description:** ${team.description}\n\n`;
    }

    for (const channel of channels) {
      const channelMessages = messages.filter(m => m.channel_id === channel.id);
      if (channelMessages.length === 0) continue;

      markdown += `## #${channel.name}\n\n`;
      if (channel.description) {
        markdown += `*${channel.description}*\n\n`;
      }

      // Group messages by date
      const messagesByDate = channelMessages.reduce((acc, msg) => {
        const date = new Date(msg.created_at).toDateString();
        if (!acc[date]) acc[date] = [];
        acc[date].push(msg);
        return acc;
      }, {});

      for (const [date, dayMessages] of Object.entries(messagesByDate)) {
        markdown += `### ${date}\n\n`;
        
        for (const msg of dayMessages) {
          const time = new Date(msg.created_at).toLocaleTimeString();
          markdown += `**${msg.user_name}** *${time}*\n\n`;
          markdown += msg.content + '\n\n';
          
          if (msg.reactions?.length > 0) {
            const reactionGroups = msg.reactions.reduce((acc, r) => {
              if (!acc[r.emoji]) acc[r.emoji] = [];
              acc[r.emoji].push(r.user_name);
              return acc;
            }, {});
            
            const reactionStr = Object.entries(reactionGroups)
              .map(([emoji, users]) => `${emoji} ${users.length}`)
              .join(' ');
            markdown += `*Reactions: ${reactionStr}*\n\n`;
          }
        }
      }
      
      markdown += '---\n\n';
    }
    
    return markdown;
  }

  /**
   * Export tasks/todos to markdown  
   */
  static exportTasks(tasks) {
    let markdown = '# Tasks Export\n\n';
    markdown += `*Exported on: ${new Date().toISOString()}*\n\n`;
    
    // Group by status
    const grouped = tasks.reduce((acc, task) => {
      const status = task.completed ? 'Completed' : 'Active';
      if (!acc[status]) acc[status] = [];
      acc[status].push(task);
      return acc;
    }, {});

    for (const [status, statusTasks] of Object.entries(grouped)) {
      markdown += `## ${status} Tasks\n\n`;
      
      for (const task of statusTasks) {
        const checkbox = task.completed ? '[x]' : '[ ]';
        markdown += `- ${checkbox} **${task.title}**\n`;
        
        if (task.description) {
          markdown += `  \n  ${task.description}\n`;
        }
        
        if (task.due_date) {
          markdown += `  \n  📅 Due: ${new Date(task.due_date).toLocaleDateString()}\n`;
        }
        
        if (task.category) {
          markdown += `  \n  🏷️ Category: ${task.category}\n`;
        }
        
        markdown += '\n';
      }
    }
    
    return markdown;
  }

  /**
   * Export team overview to markdown
   */
  static exportTeam(team, members, channels, projects) {
    let markdown = `# Team: ${team.name}\n\n`;
    markdown += `*Exported on: ${new Date().toISOString()}*\n\n`;
    
    markdown += `**Slug:** \`${team.slug}\`\n`;
    if (team.description) {
      markdown += `**Description:** ${team.description}\n`;
    }
    markdown += `**Created:** ${new Date(team.created_at).toLocaleDateString()}\n\n`;

    // Members
    if (members?.length > 0) {
      markdown += `## Team Members (${members.length})\n\n`;
      
      const membersByRole = members.reduce((acc, member) => {
        if (!acc[member.role]) acc[member.role] = [];
        acc[member.role].push(member);
        return acc;
      }, {});

      for (const [role, roleMembers] of Object.entries(membersByRole)) {
        markdown += `### ${role.charAt(0).toUpperCase() + role.slice(1)}s\n\n`;
        for (const member of roleMembers) {
          markdown += `- **${member.name}** (${member.email})\n`;
          if (member.joined_at) {
            markdown += `  *Joined: ${new Date(member.joined_at).toLocaleDateString()}*\n`;
          }
        }
        markdown += '\n';
      }
    }

    // Channels
    if (channels?.length > 0) {
      markdown += `## Channels (${channels.length})\n\n`;
      for (const channel of channels) {
        const icon = channel.type === 'announcement' ? '📢' : 
                    channel.type === 'voice' ? '🔊' : 
                    channel.type === 'private' ? '🔒' : '💬';
        
        markdown += `- ${icon} **#${channel.name}**`;
        if (channel.description) {
          markdown += ` - ${channel.description}`;
        }
        markdown += '\n';
      }
      markdown += '\n';
    }

    // Projects  
    if (projects?.length > 0) {
      markdown += `## Projects (${projects.length})\n\n`;
      for (const project of projects) {
        const status = project.status === 'completed' ? '✅' : 
                      project.status === 'active' ? '🚀' : 
                      project.status === 'paused' ? '⏸️' : '📋';
        
        markdown += `### ${status} ${project.name}\n\n`;
        if (project.description) {
          markdown += `${project.description}\n\n`;
        }
        markdown += `**Status:** ${project.status}\n`;
        markdown += `**Created:** ${new Date(project.created_at).toLocaleDateString()}\n\n`;
      }
    }

    return markdown;
  }

  /**
   * Export activity feed to markdown
   */
  static exportActivity(activities) {
    let markdown = '# Activity Feed Export\n\n';
    markdown += `*Exported on: ${new Date().toISOString()}*\n\n`;
    
    // Group by date
    const activitiesByDate = activities.reduce((acc, activity) => {
      const date = new Date(activity.created_at).toDateString();
      if (!acc[date]) acc[date] = [];
      acc[date].push(activity);
      return acc;
    }, {});

    for (const [date, dayActivities] of Object.entries(activitiesByDate)) {
      markdown += `## ${date}\n\n`;
      
      for (const activity of dayActivities) {
        const time = new Date(activity.created_at).toLocaleTimeString();
        const emoji = activity.action_type === 'created' ? '✨' :
                     activity.action_type === 'updated' ? '📝' :
                     activity.action_type === 'completed' ? '✅' :
                     activity.action_type === 'deleted' ? '🗑️' : '📋';
        
        markdown += `- ${emoji} **${activity.actor_user_name}** ${activity.action_type} ${activity.resource_type}`;
        
        if (activity.resource_name) {
          markdown += ` "${activity.resource_name}"`;
        }
        
        markdown += ` *${time}*\n`;
      }
      markdown += '\n';
    }
    
    return markdown;
  }

  /**
   * Convert markdown back to structured data (for conflict resolution)
   */
  static parseMarkdownToData(markdown, type) {
    // This would be used for conflict resolution
    // Parse markdown back into data structures for merging
    // Implementation would depend on the specific format
    
    const lines = markdown.split('\n');
    const data = [];
    
    // Basic parser - would need more sophisticated parsing for production
    let currentItem = null;
    
    for (const line of lines) {
      if (line.startsWith('### ') && type === 'clipboard') {
        if (currentItem) data.push(currentItem);
        currentItem = { title: line.slice(4) };
      } else if (line.startsWith('**Tags:**') && currentItem) {
        currentItem.tags = line.slice(9).split(', ').map(tag => tag.replace(/`/g, ''));
      }
    }
    
    if (currentItem) data.push(currentItem);
    return data;
  }
}

export default MarkdownExporter;