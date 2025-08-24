"use client";

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskForm } from './task-form';
import { Timer } from './timer-widget';
import { 
  Edit, 
  Trash2, 
  Clock, 
  Calendar, 
  DollarSign, 
  Timer as TimerIcon,
  PlayCircle,
  StopCircle 
} from 'lucide-react';
import { toast } from 'sonner';

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-blue-500',  
  high: 'bg-orange-500',
  urgent: 'bg-red-500'
};

const statusColors = {
  pending: 'bg-gray-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500'
};

export function TaskItem({ task, isEditing, onEdit, onUpdate, onDelete, onCancelEdit }) {
  const [timerRunning, setTimerRunning] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString();
  };

  const handleStatusToggle = () => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    onUpdate({ status: newStatus });
  };

  const handleStartTimer = async () => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          todoId: task.id,
          description: `Working on: ${task.title}`,
          hourlyRate: task.hourly_rate || 0
        })
      });

      if (response.ok) {
        setTimerRunning(true);
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to start timer');
      }
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  };

  const handleStopTimer = async () => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'DELETE'
      });

      if (response.ok) {
        setTimerRunning(false);
        // Refresh task data to show updated time
      }
    } catch (error) {
      console.error('Error stopping timer:', error);
    }
  };

  if (isEditing) {
    return (
      <TaskForm
        task={task}
        onSubmit={onUpdate}
        onCancel={onCancelEdit}
      />
    );
  }

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            {/* Title and Status */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleStatusToggle}
                className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                  task.status === 'completed'
                    ? 'bg-green-500 border-green-500 text-white'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {task.status === 'completed' && '✓'}
              </button>
              <h3 className={`font-medium ${task.status === 'completed' ? 'line-through text-gray-500' : ''}`}>
                {task.title}
              </h3>
              <Badge className={`${statusColors[task.status]} text-white text-xs`}>
                {task.status.replace('_', ' ')}
              </Badge>
              <Badge className={`${priorityColors[task.priority]} text-white text-xs`}>
                {task.priority}
              </Badge>
            </div>

            {/* Description */}
            {task.description && (
              <p className="text-sm text-gray-600">{task.description}</p>
            )}

            {/* Tags */}
            {task.tags && (
              <div className="flex gap-1 flex-wrap">
                {(typeof task.tags === 'string' ? JSON.parse(task.tags) : task.tags).filter(tag => tag).map(tag => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Meta Information */}
            <div className="flex gap-4 text-xs text-gray-500">
              {task.due_date && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(task.due_date)}
                </div>
              )}
              {task.estimated_hours && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {task.estimated_hours}h est.
                </div>
              )}
              {task.hourly_rate && (
                <div className="flex items-center gap-1">
                  <DollarSign className="w-3 h-3" />
                  ${task.hourly_rate}/hr
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Time Tracking */}
            {task.track_time && (
              <div className="flex items-center gap-1">
                {timerRunning ? (
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={handleStopTimer}
                  >
                    <StopCircle className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={handleStartTimer}
                  >
                    <PlayCircle className="w-4 h-4" />
                  </Button>
                )}
              </div>
            )}

            <Button size="sm" variant="outline" onClick={onEdit}>
              <Edit className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="destructive" onClick={onDelete}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}