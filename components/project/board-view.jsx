"use client";

import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Plus, 
  MoreVertical, 
  Calendar,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  Flag
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const COLUMN_CONFIG = {
  'pending': {
    title: 'To Do',
    color: 'border-border bg-muted/50',
    icon: Circle,
    limit: null
  },
  'in_progress': {
    title: 'In Progress', 
    color: 'border-accent bg-accent/10',
    icon: Play,
    limit: 3 // WIP limit
  },
  'review': {
    title: 'Review',
    color: 'border-muted bg-muted/30', 
    icon: Pause,
    limit: 2
  },
  'completed': {
    title: 'Done',
    color: 'border-primary bg-primary/10',
    icon: CheckCircle2,
    limit: null
  }
};

const PRIORITY_CONFIG = {
  'low': { color: 'bg-muted text-muted-foreground border-border', icon: null },
  'medium': { color: 'bg-accent text-accent-foreground border-accent', icon: null },
  'high': { color: 'bg-secondary text-secondary-foreground border-secondary', icon: Flag },
  'urgent': { color: 'bg-destructive text-destructive-foreground border-destructive', icon: AlertCircle }
};

function TaskCard({ task, index }) {
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
  const PriorityIcon = priority.icon;

  const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const isOverdue = date < now && task.status !== 'completed';
    
    return {
      formatted: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      isOverdue
    };
  };

  const dueDate = formatDate(task.due_date);

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <Card 
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`mb-3 cursor-move transition-shadow hover:shadow-md ${
            snapshot.isDragging ? 'shadow-lg rotate-2' : ''
          }`}
        >
          <CardContent className="p-4">
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-medium text-sm leading-tight line-clamp-2">
                  {task.title}
                </h4>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 w-7 shrink-0 p-0 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem>Edit Task</DropdownMenuItem>
                    <DropdownMenuItem>Add Comment</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Description */}
              {task.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {task.description}
                </p>
              )}

              {/* Tags */}
              {task.tags && Array.isArray(task.tags) && task.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {task.tags.slice(0, 3).map((tag, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs px-1.5 py-0.5">
                      {tag}
                    </Badge>
                  ))}
                  {task.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                      +{task.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between text-xs">
                {/* Left side - Priority & Due date */}
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={`text-xs px-1.5 py-0.5 ${priority.color}`}
                  >
                    {PriorityIcon && <PriorityIcon className="w-3 h-3 mr-1" />}
                    {task.priority}
                  </Badge>
                  
                  {dueDate && (
                    <div className={`flex items-center gap-1 ${
                      dueDate.isOverdue ? 'text-red-600' : 'text-muted-foreground'
                    }`}>
                      <Calendar className="w-3 h-3" />
                      <span>{dueDate.formatted}</span>
                    </div>
                  )}
                </div>

                {/* Right side - Time & Assignee */}
                <div className="flex items-center gap-2">
                  {task.estimated_hours && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{task.estimated_hours}h</span>
                    </div>
                  )}
                  
                  {task.assigned_to && (
                    <Avatar className="w-5 h-5">
                      <AvatarImage src={task.assigned_to.avatar} />
                      <AvatarFallback className="text-xs">
                        {task.assigned_to.name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </Draggable>
  );
}

function KanbanColumn({ column, tasks, index }) {
  const config = COLUMN_CONFIG[column.id] || COLUMN_CONFIG.pending;
  const Icon = config.icon;
  const taskCount = tasks.length;
  const isOverLimit = config.limit && taskCount > config.limit;

  return (
    <div className="w-[calc(100vw-5rem)] max-w-80 flex-shrink-0 snap-start sm:w-80">
      <Card className={`h-full ${config.color}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4" />
              <CardTitle className="text-sm font-medium">
                {config.title}
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {taskCount}
              </Badge>
              {config.limit && (
                <Badge 
                  variant={isOverLimit ? "destructive" : "outline"} 
                  className="text-xs"
                >
                  /{config.limit}
                </Badge>
              )}
            </div>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <Droppable droppableId={column.id}>
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`min-h-[200px] transition-colors ${
                  snapshot.isDraggingOver ? 'bg-primary/5 rounded-lg' : ''
                }`}
              >
                <ScrollArea className="h-[calc(100dvh-300px)]">
                  <div className="space-y-2 group">
                    {tasks.map((task, index) => (
                      <TaskCard key={task.id} task={task} index={index} />
                    ))}
                    {provided.placeholder}
                  </div>
                </ScrollArea>
              </div>
            )}
          </Droppable>
        </CardContent>
      </Card>
    </div>
  );
}

export function BoardView({ projectId, initialTasks = [], projectConfig = {} }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [project, setProject] = useState(null);
  
  // Default configuration - can be overridden by project settings
  const defaultConfig = {
    task_statuses: ['backlog', 'to_do', 'in_progress', 'review', 'done'],
    default_status: 'to_do',
    wip_limits: {
      in_progress: 3,
      review: 2
    },
    allow_multiple_active: true,
    show_assignee: true,
    show_due_dates: true,
    show_estimates: true
  };

  const config = { ...defaultConfig, ...projectConfig };
  const [columns, setColumns] = useState(
    config.task_statuses.map(status => ({
      id: status,
      title: COLUMN_CONFIG[status]?.title || status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
      color: COLUMN_CONFIG[status]?.color || 'border-border bg-muted/50',
      icon: COLUMN_CONFIG[status]?.icon || Circle,
      limit: config.wip_limits?.[status] || null
    }))
  );

  // Fetch project configuration if projectId is provided
  useEffect(() => {
    if (projectId && projectId !== 'all') {
      fetchProjectConfig();
    }
  }, [projectId]);

  const fetchProjectConfig = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`);
      if (response.ok) {
        const data = await response.json();
        setProject(data.project);
        
        // Update configuration based on project settings
        if (data.project.settings) {
          const projectSettings = typeof data.project.settings === 'string' 
            ? JSON.parse(data.project.settings) 
            : data.project.settings;
          
          const newConfig = { ...defaultConfig, ...projectSettings };
          setColumns(
            newConfig.task_statuses.map(status => ({
              id: status,
              title: COLUMN_CONFIG[status]?.title || status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
              color: COLUMN_CONFIG[status]?.color || 'border-border bg-muted/50',
              icon: COLUMN_CONFIG[status]?.icon || Circle,
              limit: newConfig.wip_limits?.[status] || null
            }))
          );
        }
      }
    } catch (error) {
      console.error('Error fetching project config:', error);
    }
  };

  // Group tasks by status
  const tasksByStatus = tasks.reduce((acc, task) => {
    const status = task.status || 'pending';
    if (!acc[status]) acc[status] = [];
    acc[status].push(task);
    return acc;
  }, {});

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    // No destination or same position
    if (!destination || (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    )) {
      return;
    }

    // Find the task being moved
    const task = tasks.find(t => t.id === draggableId);
    if (!task) return;

    // Create new tasks array with updated status
    const newTasks = tasks.map(t => 
      t.id === draggableId 
        ? { ...t, status: destination.droppableId }
        : t
    );

    // Optimistic update
    setTasks(newTasks);

    // API call to update task status
    try {
      const response = await fetch(`/api/tasks/${draggableId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: destination.droppableId
        })
      });

      if (!response.ok) {
        // Revert on failure
        setTasks(tasks);
        console.error('Failed to update task status');
      }
    } catch (error) {
      // Revert on error
      setTasks(tasks);
      console.error('Error updating task:', error);
    }
  };

  // Load tasks for project
  useEffect(() => {
    if (!projectId) return;
    
    const fetchTasks = async () => {
      try {
        const response = await fetch(`/api/tasks?projectId=${projectId}`);
        if (response.ok) {
          const data = await response.json();
          setTasks(data.tasks || []);
        }
      } catch (error) {
        console.error('Error fetching tasks:', error);
      }
    };

    fetchTasks();
  }, [projectId]);

  return (
    <div className="h-full">
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex h-full snap-x snap-mandatory gap-4 overflow-x-auto p-3 sm:gap-6 sm:p-6">
          {columns.map((column, index) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={tasksByStatus[column.id] || []}
              index={index}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}

export default BoardView;