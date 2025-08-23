"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  CheckSquare, 
  FolderOpen, 
  Users, 
  Clock,
  Plus,
  Edit3,
  Trash2,
  Play,
  Square
} from 'lucide-react';

const actionIcons = {
  created: Plus,
  updated: Edit3,
  deleted: Trash2,
  completed: CheckSquare,
  started: Play,
  stopped: Square
};

const resourceIcons = {
  todo: CheckSquare,
  project: FolderOpen,
  team: Users,
  timer: Clock
};

export function ActivityFeed({ teamId = null, limit = 10 }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [teamId, limit]);

  const fetchActivities = async () => {
    try {
      const url = teamId 
        ? `/api/activities?teamId=${teamId}&limit=${limit}`
        : `/api/activities?limit=${limit}`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setActivities(data.activities || []);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getActivityMessage = (activity) => {
    const action = activity.action_type;
    const resource = activity.resource_type;
    const metadata = activity.metadata ? JSON.parse(activity.metadata) : {};

    switch (`${action}_${resource}`) {
      case 'created_todo':
        return `created task "${metadata.title || 'Untitled'}"`;
      case 'completed_todo':
        return `completed task "${metadata.title || 'Untitled'}"`;
      case 'created_project':
        return `created project "${metadata.name || 'Untitled'}"`;
      case 'created_team':
        return `created team "${metadata.name || 'Untitled'}"`;
      case 'started_timer':
        return `started timer${metadata.description ? ` for "${metadata.description}"` : ''}`;
      case 'stopped_timer':
        return `stopped timer (${metadata.duration || '0'}s)`;
      default:
        return `${action} ${resource}`;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center text-muted-foreground py-4">
            No recent activity
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map(activity => {
              const ActionIcon = actionIcons[activity.action_type] || Activity;
              const ResourceIcon = resourceIcons[activity.resource_type] || CheckSquare;
              
              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="text-xs">
                      {getInitials(activity.actor_name)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {activity.actor_name}
                      </span>
                      <ActionIcon className="w-3 h-3 text-muted-foreground" />
                      <ResourceIcon className="w-3 h-3 text-muted-foreground" />
                    </div>
                    
                    <p className="text-sm text-muted-foreground">
                      {getActivityMessage(activity)}
                    </p>
                    
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(activity.created_at)}
                      </span>
                      {activity.team_id && (
                        <Badge variant="outline" className="text-xs">
                          Team
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}