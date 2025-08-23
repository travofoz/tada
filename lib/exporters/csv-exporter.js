/**
 * CSV Exporter - Convert data structures to CSV format
 */

export class CSVExporter {
  
  /**
   * Convert array of objects to CSV string
   */
  static arrayToCSV(data, columns = null) {
    if (!data || data.length === 0) return '';
    
    // Auto-detect columns if not provided
    if (!columns) {
      columns = Object.keys(data[0]);
    }
    
    // Create header row
    const csvRows = [columns.map(col => `"${col}"`).join(',')];
    
    // Create data rows
    for (const item of data) {
      const row = columns.map(col => {
        let value = item[col] || '';
        
        // Handle arrays and objects
        if (Array.isArray(value)) {
          value = value.join('; ');
        } else if (typeof value === 'object' && value !== null) {
          value = JSON.stringify(value);
        }
        
        // Escape quotes and wrap in quotes
        value = String(value).replace(/"/g, '""');
        return `"${value}"`;
      }).join(',');
      
      csvRows.push(row);
    }
    
    return csvRows.join('\n');
  }

  /**
   * Export clipboard items to CSV
   */
  static exportClipboard(items) {
    const columns = [
      'title',
      'content_type', 
      'content',
      'tags',
      'is_favorite',
      'usage_count',
      'last_used_at',
      'created_at'
    ];
    
    const processedItems = items.map(item => ({
      ...item,
      tags: Array.isArray(item.tags) ? item.tags.join('; ') : item.tags,
      is_favorite: item.is_favorite ? 'Yes' : 'No',
      last_used_at: item.last_used_at || 'Never',
      created_at: new Date(item.created_at).toLocaleString()
    }));
    
    return this.arrayToCSV(processedItems, columns);
  }

  /**
   * Export tasks to CSV
   */
  static exportTasks(tasks) {
    const columns = [
      'title',
      'description',
      'completed',
      'category',
      'due_date',
      'created_at',
      'completed_at'
    ];
    
    const processedTasks = tasks.map(task => ({
      ...task,
      completed: task.completed ? 'Yes' : 'No',
      due_date: task.due_date ? new Date(task.due_date).toLocaleDateString() : '',
      created_at: new Date(task.created_at).toLocaleString(),
      completed_at: task.completed_at ? new Date(task.completed_at).toLocaleString() : ''
    }));
    
    return this.arrayToCSV(processedTasks, columns);
  }

  /**
   * Export team members to CSV
   */
  static exportTeamMembers(members) {
    const columns = [
      'name',
      'email', 
      'role',
      'status',
      'joined_at'
    ];
    
    const processedMembers = members.map(member => ({
      ...member,
      joined_at: new Date(member.joined_at).toLocaleString()
    }));
    
    return this.arrayToCSV(processedMembers, columns);
  }

  /**
   * Export chat messages to CSV
   */
  static exportChatMessages(messages) {
    const columns = [
      'channel_name',
      'user_name',
      'content',
      'message_type',
      'created_at',
      'edited_at'
    ];
    
    const processedMessages = messages.map(msg => ({
      channel_name: msg.channel_name,
      user_name: msg.user_name,
      content: msg.content,
      message_type: msg.message_type || 'text',
      created_at: new Date(msg.created_at).toLocaleString(),
      edited_at: msg.edited_at ? new Date(msg.edited_at).toLocaleString() : ''
    }));
    
    return this.arrayToCSV(processedMessages, columns);
  }

  /**
   * Export activity feed to CSV
   */
  static exportActivity(activities) {
    const columns = [
      'actor_user_name',
      'action_type',
      'resource_type', 
      'resource_name',
      'team_name',
      'created_at'
    ];
    
    const processedActivities = activities.map(activity => ({
      ...activity,
      created_at: new Date(activity.created_at).toLocaleString()
    }));
    
    return this.arrayToCSV(processedActivities, columns);
  }

  /**
   * Export time tracking sessions to CSV
   */
  static exportTimeSessions(sessions) {
    const columns = [
      'description',
      'task_name',
      'project_name',
      'start_time',
      'end_time',
      'duration_minutes',
      'hourly_rate',
      'billable',
      'created_at'
    ];
    
    const processedSessions = sessions.map(session => ({
      ...session,
      duration_minutes: session.duration ? Math.round(session.duration / 60) : 0,
      billable: session.billable ? 'Yes' : 'No',
      start_time: new Date(session.start_time).toLocaleString(),
      end_time: session.end_time ? new Date(session.end_time).toLocaleString() : '',
      created_at: new Date(session.created_at).toLocaleString()
    }));
    
    return this.arrayToCSV(processedSessions, columns);
  }

  /**
   * Export projects to CSV
   */
  static exportProjects(projects) {
    const columns = [
      'name',
      'description',
      'status',
      'team_name',
      'owner_name',
      'created_at',
      'updated_at'
    ];
    
    const processedProjects = projects.map(project => ({
      ...project,
      created_at: new Date(project.created_at).toLocaleString(),
      updated_at: project.updated_at ? new Date(project.updated_at).toLocaleString() : ''
    }));
    
    return this.arrayToCSV(processedProjects, columns);
  }

  /**
   * Generate filename with timestamp
   */
  static generateFilename(baseName, extension = 'csv') {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    return `${baseName}-${timestamp}.${extension}`;
  }

  /**
   * Create downloadable blob
   */
  static createDownloadBlob(csvContent) {
    return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  }

  /**
   * Trigger download in browser
   */
  static downloadCSV(csvContent, filename) {
    const blob = this.createDownloadBlob(csvContent);
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }
}

export default CSVExporter;