/**
 * XML Exporter - Convert data structures to LLM-friendly XML format
 * Perfect for AI processing with structured tags!
 */

export class XMLExporter {
  
  /**
   * Escape XML special characters
   */
  static escapeXML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Convert object to XML attributes string
   */
  static attributesToString(attrs) {
    return Object.entries(attrs)
      .map(([key, value]) => `${key}="${this.escapeXML(value)}"`)
      .join(' ');
  }

  /**
   * Export clipboard items to XML
   */
  static exportClipboard(items) {
    const totalUsage = items.reduce((sum, i) => sum + (i.usage_count || 0), 0);
    const contentTypes = [...new Set(items.map(i => i.content_type))];
    
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<clipboard_export exported_at="${new Date().toISOString()}" total_items="${items.length}" total_usage="${totalUsage}">\n`;
    xml += `  <metadata>\n`;
    xml += `    <content_types>${contentTypes.map(type => `<type>${type}</type>`).join('')}</content_types>\n`;
    xml += `    <export_summary>Cloud clipboard containing ${items.length} items with ${totalUsage} total usages</export_summary>\n`;
    xml += `  </metadata>\n`;
    xml += `  <items>\n`;
    
    for (const item of items) {
      const attrs = this.attributesToString({
        id: item.id,
        type: item.content_type,
        favorite: item.is_favorite ? 'true' : 'false',
        usage_count: item.usage_count || 0,
        created: item.created_at
      });
      
      xml += `    <item ${attrs}>\n`;
      xml += `      <title>${this.escapeXML(item.title || 'Untitled')}</title>\n`;
      xml += `      <content><![CDATA[${item.content}]]></content>\n`;
      
      if (item.tags && item.tags.length > 0) {
        xml += `      <tags>\n`;
        item.tags.forEach(tag => {
          xml += `        <tag>${this.escapeXML(tag)}</tag>\n`;
        });
        xml += `      </tags>\n`;
      }
      
      xml += `    </item>\n`;
    }
    
    xml += `  </items>\n`;
    xml += `</clipboard_export>`;
    return xml;
  }

  /**
   * Export tasks to XML with semantic structure
   */
  static exportTasks(tasks) {
    const completed = tasks.filter(t => t.completed);
    const pending = tasks.filter(t => !t.completed);
    const categories = [...new Set(tasks.map(t => t.category).filter(Boolean))];
    
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<task_export exported_at="${new Date().toISOString()}">\n`;
    xml += `  <summary total="${tasks.length}" completed="${completed.length}" pending="${pending.length}">\n`;
    xml += `    <completion_rate>${tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0}%</completion_rate>\n`;
    xml += `    <categories>${categories.map(cat => `<category>${this.escapeXML(cat)}</category>`).join('')}</categories>\n`;
    xml += `  </summary>\n`;
    
    // Pending tasks
    xml += `  <pending_tasks count="${pending.length}">\n`;
    pending.forEach(task => {
      xml += this.formatTaskXML(task, '    ');
    });
    xml += `  </pending_tasks>\n`;
    
    // Completed tasks
    xml += `  <completed_tasks count="${completed.length}">\n`;
    completed.forEach(task => {
      xml += this.formatTaskXML(task, '    ');
    });
    xml += `  </completed_tasks>\n`;
    
    xml += `</task_export>`;
    return xml;
  }

  /**
   * Format single task as XML
   */
  static formatTaskXML(task, indent = '') {
    const daysUntilDue = task.due_date ? 
      Math.ceil((new Date(task.due_date) - new Date()) / (1000 * 60 * 60 * 24)) : null;
    
    const attrs = this.attributesToString({
      id: task.id,
      status: task.completed ? 'completed' : 'pending',
      priority: task.priority || 'medium',
      overdue: daysUntilDue !== null && daysUntilDue < 0 ? 'true' : 'false'
    });
    
    let xml = `${indent}<task ${attrs}>\n`;
    xml += `${indent}  <title>${this.escapeXML(task.title)}</title>\n`;
    
    if (task.description) {
      xml += `${indent}  <description><![CDATA[${task.description}]]></description>\n`;
    }
    
    xml += `${indent}  <category>${this.escapeXML(task.category || 'uncategorized')}</category>\n`;
    
    if (task.due_date) {
      xml += `${indent}  <due_date days_until="${daysUntilDue}">${task.due_date}</due_date>\n`;
    }
    
    xml += `${indent}  <timestamps>\n`;
    xml += `${indent}    <created>${task.created_at}</created>\n`;
    if (task.completed_at) {
      xml += `${indent}    <completed>${task.completed_at}</completed>\n`;
    }
    xml += `${indent}  </timestamps>\n`;
    xml += `${indent}</task>\n`;
    
    return xml;
  }

  /**
   * Export team data to XML
   */
  static exportTeam(team, members, channels, projects) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<team_export exported_at="${new Date().toISOString()}">\n`;
    
    // Team info
    xml += `  <team id="${team.id}" slug="${team.slug}" created="${team.created_at}">\n`;
    xml += `    <name>${this.escapeXML(team.name)}</name>\n`;
    if (team.description) {
      xml += `    <description><![CDATA[${team.description}]]></description>\n`;
    }
    xml += `    <statistics>\n`;
    xml += `      <member_count>${members?.length || 0}</member_count>\n`;
    xml += `      <channel_count>${channels?.length || 0}</channel_count>\n`;
    xml += `      <project_count>${projects?.length || 0}</project_count>\n`;
    xml += `    </statistics>\n`;
    xml += `  </team>\n`;
    
    // Members
    if (members?.length > 0) {
      xml += `  <members>\n`;
      members.forEach(member => {
        const attrs = this.attributesToString({
          id: member.user_id,
          role: member.role,
          status: member.status,
          joined: member.joined_at
        });
        xml += `    <member ${attrs}>\n`;
        xml += `      <name>${this.escapeXML(member.name)}</name>\n`;
        xml += `      <email>${this.escapeXML(member.email)}</email>\n`;
        xml += `      <permissions>\n`;
        const permissions = this.getRolePermissions(member.role);
        permissions.forEach(perm => {
          xml += `        <permission>${perm}</permission>\n`;
        });
        xml += `      </permissions>\n`;
        xml += `    </member>\n`;
      });
      xml += `  </members>\n`;
    }
    
    // Channels
    if (channels?.length > 0) {
      xml += `  <channels>\n`;
      channels.forEach(channel => {
        const attrs = this.attributesToString({
          id: channel.id,
          type: channel.type,
          private: channel.type === 'private' ? 'true' : 'false',
          announcement_only: channel.type === 'announcement' ? 'true' : 'false'
        });
        xml += `    <channel ${attrs}>\n`;
        xml += `      <name>${this.escapeXML(channel.name)}</name>\n`;
        if (channel.description) {
          xml += `      <description><![CDATA[${channel.description}]]></description>\n`;
        }
        xml += `    </channel>\n`;
      });
      xml += `  </channels>\n`;
    }
    
    // Projects
    if (projects?.length > 0) {
      xml += `  <projects>\n`;
      projects.forEach(project => {
        const attrs = this.attributesToString({
          id: project.id,
          status: project.status,
          owner: project.owner_name
        });
        xml += `    <project ${attrs}>\n`;
        xml += `      <name>${this.escapeXML(project.name)}</name>\n`;
        if (project.description) {
          xml += `      <description><![CDATA[${project.description}]]></description>\n`;
        }
        xml += `      <timestamps>\n`;
        xml += `        <created>${project.created_at}</created>\n`;
        if (project.updated_at) {
          xml += `        <updated>${project.updated_at}</updated>\n`;
        }
        xml += `      </timestamps>\n`;
        xml += `    </project>\n`;
      });
      xml += `  </projects>\n`;
    }
    
    xml += `</team_export>`;
    return xml;
  }

  /**
   * Export chat messages to XML
   */
  static exportChat(team, channels, messages) {
    const messagesByChannel = messages.reduce((acc, msg) => {
      if (!acc[msg.channel_id]) acc[msg.channel_id] = [];
      acc[msg.channel_id].push(msg);
      return acc;
    }, {});

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<chat_export exported_at="${new Date().toISOString()}" team="${this.escapeXML(team.name)}">\n`;
    
    xml += `  <conversation_summary>\n`;
    xml += `    <total_messages>${messages.length}</total_messages>\n`;
    xml += `    <active_channels>${Object.keys(messagesByChannel).length}</active_channels>\n`;
    xml += `    <participants>\n`;
    const users = [...new Set(messages.map(m => m.user_name))];
    users.forEach(user => {
      const userMsgCount = messages.filter(m => m.user_name === user).length;
      xml += `      <participant name="${this.escapeXML(user)}" message_count="${userMsgCount}"/>\n`;
    });
    xml += `    </participants>\n`;
    xml += `  </conversation_summary>\n`;

    xml += `  <channels>\n`;
    channels.forEach(channel => {
      const channelMessages = messagesByChannel[channel.id] || [];
      xml += `    <channel id="${channel.id}" name="${this.escapeXML(channel.name)}" type="${channel.type}" message_count="${channelMessages.length}">\n`;
      
      if (channel.description) {
        xml += `      <description><![CDATA[${channel.description}]]></description>\n`;
      }
      
      if (channelMessages.length > 0) {
        xml += `      <messages>\n`;
        channelMessages.forEach(msg => {
          const attrs = this.attributesToString({
            id: msg.id,
            user: msg.user_name,
            timestamp: msg.created_at,
            edited: msg.edited_at ? 'true' : 'false'
          });
          xml += `        <message ${attrs}>\n`;
          xml += `          <content><![CDATA[${msg.content}]]></content>\n`;
          
          if (msg.reactions?.length > 0) {
            xml += `          <reactions>\n`;
            const reactionCounts = msg.reactions.reduce((acc, r) => {
              if (!acc[r.emoji]) acc[r.emoji] = [];
              acc[r.emoji].push(r.user_name);
              return acc;
            }, {});
            
            Object.entries(reactionCounts).forEach(([emoji, users]) => {
              xml += `            <reaction emoji="${this.escapeXML(emoji)}" count="${users.length}">\n`;
              users.forEach(user => {
                xml += `              <reactor>${this.escapeXML(user)}</reactor>\n`;
              });
              xml += `            </reaction>\n`;
            });
            xml += `          </reactions>\n`;
          }
          
          xml += `        </message>\n`;
        });
        xml += `      </messages>\n`;
      }
      
      xml += `    </channel>\n`;
    });
    xml += `  </channels>\n`;
    
    xml += `</chat_export>`;
    return xml;
  }

  /**
   * Export activity feed to XML
   */
  static exportActivity(activities) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<activity_export exported_at="${new Date().toISOString()}" total_activities="${activities.length}">\n`;
    
    // Analytics
    const activityByType = activities.reduce((acc, activity) => {
      if (!acc[activity.action_type]) acc[activity.action_type] = 0;
      acc[activity.action_type]++;
      return acc;
    }, {});

    xml += `  <analytics>\n`;
    xml += `    <activity_by_type>\n`;
    Object.entries(activityByType).forEach(([type, count]) => {
      xml += `      <activity_type name="${type}" count="${count}"/>\n`;
    });
    xml += `    </activity_by_type>\n`;
    xml += `  </analytics>\n`;

    // Timeline
    xml += `  <timeline>\n`;
    activities.forEach(activity => {
      const attrs = this.attributesToString({
        timestamp: activity.created_at,
        actor: activity.actor_user_name,
        action: activity.action_type,
        resource: activity.resource_type,
        team: activity.team_name || ''
      });
      
      xml += `    <activity ${attrs}>\n`;
      if (activity.resource_name) {
        xml += `      <resource_name>${this.escapeXML(activity.resource_name)}</resource_name>\n`;
      }
      if (activity.metadata) {
        xml += `      <context><![CDATA[${JSON.stringify(activity.metadata)}]]></context>\n`;
      }
      xml += `    </activity>\n`;
    });
    xml += `  </timeline>\n`;
    
    xml += `</activity_export>`;
    return xml;
  }

  /**
   * Helper: Get role permissions
   */
  static getRolePermissions(role) {
    const permissions = {
      owner: ['read', 'write', 'delete', 'manage_members', 'manage_channels', 'manage_settings'],
      admin: ['read', 'write', 'delete', 'manage_channels'],
      member: ['read', 'write']
    };
    return permissions[role] || permissions.member;
  }

  /**
   * Create LLM-optimized XML with semantic hints
   */
  static createLLMOptimizedXML(data, dataType, context = {}) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<!-- LLM-Optimized XML Export -->\n`;
    xml += `<!-- Data Type: ${dataType} -->\n`;
    xml += `<!-- Context: ${JSON.stringify(context)} -->\n`;
    xml += `<!-- Semantic Hints: This XML contains structured data for AI processing -->\n`;
    xml += `<llm_export type="${dataType}" timestamp="${new Date().toISOString()}">\n`;
    xml += `  <processing_hints>\n`;
    xml += `    <data_structure>hierarchical</data_structure>\n`;
    xml += `    <content_encoding>utf-8</content_encoding>\n`;
    xml += `    <semantic_tags>enabled</semantic_tags>\n`;
    xml += `    <ai_friendly>true</ai_friendly>\n`;
    xml += `  </processing_hints>\n`;
    xml += data;
    xml += `</llm_export>`;
    
    return xml;
  }

  /**
   * Validate XML structure
   */
  static validateXML(xmlString) {
    try {
      if (typeof DOMParser !== 'undefined') {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, 'application/xml');
        const parseError = doc.getElementsByTagName('parsererror');
        return parseError.length === 0;
      }
      return true; // Assume valid if no parser available
    } catch {
      return false;
    }
  }
}

export default XMLExporter;