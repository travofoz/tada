"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Bell, 
  BellOff,
  Check, 
  CheckCheck, 
  Trash2, 
  ExternalLink,
  Users,
  CheckSquare,
  FolderOpen,
  Timer,
  UserPlus,
  MessageCircle,
  Calendar,
  Zap,
  AlertTriangle,
  Info,
  Star,
  Gift
} from 'lucide-react';
import { websocketAPI } from '@/lib/websocket/client';
import { formatDistanceToNow } from 'date-fns';

const notificationIcons = {
  // Team notifications
  'team_invite': UserPlus,
  'member_joined': Users,
  'member_left': Users,
  
  // Task notifications  
  'task_assigned': CheckSquare,
  'task_completed': Check,
  'task_due_soon': Calendar,
  'task_overdue': AlertTriangle,
  'task_commented': MessageCircle,
  
  // Project notifications
  'project_created': FolderOpen,
  'project_updated': FolderOpen,
  'project_deadline': Calendar,
  
  // Timer notifications
  'timer_reminder': Timer,
  'time_tracked': Timer,
  
  // System notifications
  'webhook_failed': AlertTriangle,
  'webhook_success': Check,
  'system_update': Info,
  'achievement': Star,
  'special_event': Gift
};

const notificationColors = {
  'team_invite': 'text-blue-500',
  'member_joined': 'text-green-500',
  'task_assigned': 'text-purple-500',
  'task_completed': 'text-green-500',
  'task_due_soon': 'text-yellow-500',
  'task_overdue': 'text-red-500',
  'project_created': 'text-blue-500',
  'timer_reminder': 'text-orange-500',
  'webhook_failed': 'text-red-500',
  'webhook_success': 'text-green-500',
  'achievement': 'text-yellow-500',
  'default': 'text-gray-500'
};

export function NotificationCenter({ className = "" }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, team, tasks, system

  useEffect(() => {
    fetchNotifications();
    
    // Setup WebSocket listeners for real-time notifications
    websocketAPI.onNotification((notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      
      // Show browser notification if permission granted
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/icon-192.png',
          badge: '/badge-72.png'
        });
      }
    });

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications?limit=100');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true })
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.read_at);
      
      for (const notification of unreadNotifications) {
        await fetch(`/api/notifications/${notification.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ read: true })
        });
      }

      setNotifications(prev => 
        prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        const notification = notifications.find(n => n.id === id);
        setNotifications(prev => prev.filter(n => n.id !== id));
        if (!notification.read_at) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getFilteredNotifications = () => {
    let filtered = notifications;
    
    switch (filter) {
      case 'unread':
        filtered = notifications.filter(n => !n.read_at);
        break;
      case 'team':
        filtered = notifications.filter(n => 
          n.type.includes('team') || n.type.includes('member')
        );
        break;
      case 'tasks':
        filtered = notifications.filter(n => 
          n.type.includes('task') || n.type.includes('project')
        );
        break;
      case 'system':
        filtered = notifications.filter(n => 
          n.type.includes('webhook') || n.type.includes('system')
        );
        break;
    }
    
    return filtered;
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  };

  const formatTime = (dateString) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'Unknown time';
    }
  };

  const filteredNotifications = getFilteredNotifications();

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center">Loading notifications...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
            {unreadCount > 0 && (
              <Badge variant="destructive" className="ml-2">
                {unreadCount}
              </Badge>
            )}
          </CardTitle>
          
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button size="sm" variant="outline" onClick={markAllAsRead}>
                <CheckCheck className="w-4 h-4 mr-2" />
                Mark All Read
              </Button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {[
            { key: 'all', label: 'All', count: notifications.length },
            { key: 'unread', label: 'Unread', count: unreadCount },
            { key: 'team', label: 'Team', count: notifications.filter(n => n.type.includes('team')).length },
            { key: 'tasks', label: 'Tasks', count: notifications.filter(n => n.type.includes('task')).length },
            { key: 'system', label: 'System', count: notifications.filter(n => n.type.includes('system')).length }
          ].map(tab => (
            <Button
              key={tab.key}
              size="sm"
              variant={filter === tab.key ? 'default' : 'outline'}
              onClick={() => setFilter(tab.key)}
              className="relative shrink-0"
            >
              {tab.label}
              {tab.count > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {tab.count}
                </Badge>
              )}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <ScrollArea className="h-96">
          {filteredNotifications.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <BellOff className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No notifications to show</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredNotifications.map(notification => {
                const Icon = notificationIcons[notification.type] || Bell;
                const iconColor = notificationColors[notification.type] || notificationColors.default;
                const isUnread = !notification.read_at;
                
                return (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-muted/50 transition-colors ${
                      isUnread ? 'bg-blue-50/50 border-l-2 border-l-blue-500' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className={`flex-shrink-0 ${iconColor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <h4 className={`text-sm font-medium ${isUnread ? 'font-semibold' : ''}`}>
                              {notification.title}
                            </h4>
                            {notification.message && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {notification.message}
                              </p>
                            )}
                            
                            <div className="mt-2 flex flex-wrap items-center gap-2 sm:gap-4">
                              <span className="text-xs text-muted-foreground">
                                {formatTime(notification.created_at)}
                              </span>
                              
                              {notification.actor_name && (
                                <div className="flex items-center gap-1">
                                  <Avatar className="w-4 h-4">
                                    <AvatarFallback className="text-xs">
                                      {getInitials(notification.actor_name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-xs text-muted-foreground">
                                    {notification.actor_name}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 gap-1">
                            {notification.action_url && (
                              <Button size="sm" variant="ghost" asChild>
                                <a href={notification.action_url}>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </Button>
                            )}
                            
                            {isUnread && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => markAsRead(notification.id)}
                              >
                                <Check className="w-3 h-3" />
                              </Button>
                            )}
                            
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteNotification(notification.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}