"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ChevronDown,
  ChevronRight,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Play,
  Users,
  TrendingUp,
  Target,
  Milestone,
  ArrowDown
} from 'lucide-react';

const PHASE_COLORS = {
  'requirements': 'bg-primary',
  'design': 'bg-secondary', 
  'development': 'bg-accent',
  'testing': 'bg-muted',
  'deployment': 'bg-destructive',
  'maintenance': 'bg-border'
};

const PHASE_CONFIG = {
  'requirements': {
    title: 'Requirements Analysis',
    description: 'Gather and analyze project requirements',
    icon: Target,
    color: 'bg-primary'
  },
  'design': {
    title: 'System Design',
    description: 'Create system architecture and UI/UX design',
    icon: Users,
    color: 'bg-secondary'
  },
  'development': {
    title: 'Development',
    description: 'Implementation and coding',
    icon: Play,
    color: 'bg-accent'
  },
  'testing': {
    title: 'Testing',
    description: 'Quality assurance and testing',
    icon: CheckCircle2,
    color: 'bg-muted'
  },
  'deployment': {
    title: 'Deployment',
    description: 'Release and deployment to production',
    icon: TrendingUp,
    color: 'bg-destructive'
  },
  'maintenance': {
    title: 'Maintenance',
    description: 'Ongoing support and maintenance',
    icon: Circle,
    color: 'bg-border'
  }
};

function PhaseCard({ phase, tasks, isExpanded, onToggle }) {
  const config = PHASE_CONFIG[phase.id] || PHASE_CONFIG.development;
  const Icon = config.icon;
  
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  
  const totalHours = tasks.reduce((sum, task) => sum + (task.estimated_hours || 0), 0);
  const completedHours = tasks
    .filter(t => t.status === 'completed')
    .reduce((sum, task) => sum + (task.estimated_hours || 0), 0);

  const getStatusColor = () => {
    if (progress === 100) return 'border-primary bg-primary/10';
    if (inProgressTasks > 0) return 'border-accent bg-accent/10';
    if (progress > 0) return 'border-muted bg-muted/30';
    return 'border-border bg-muted';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card className={`mb-4 ${getStatusColor()}`}>
      <CardHeader 
        className="cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={onToggle}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2 sm:items-center sm:gap-3">
            {isExpanded ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
            <div className={`w-3 h-3 rounded-full ${config.color}`} />
            <div>
              <CardTitle className="text-lg">{config.title}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{config.description}</p>
            </div>
          </div>
          
          <div className="flex shrink-0 flex-wrap items-center gap-3 text-sm sm:gap-4">
            <div className="text-right">
              <div className="font-medium">{completedTasks}/{totalTasks} tasks</div>
              <div className="text-muted-foreground">{completedHours}h/{totalHours}h</div>
            </div>
            <div className="w-24 sm:w-32">
              <Progress value={progress} className="h-2" />
              <div className="text-xs text-muted-foreground mt-1 text-center">
                {Math.round(progress)}%
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent>
          <div className="space-y-3">
            {/* Phase Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{completedTasks}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-accent">{inProgressTasks}</div>
                <div className="text-xs text-muted-foreground">In Progress</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-muted-foreground">{totalTasks - completedTasks - inProgressTasks}</div>
                <div className="text-xs text-muted-foreground">Pending</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary">{totalHours}h</div>
                <div className="text-xs text-muted-foreground">Estimated</div>
              </div>
            </div>

            {/* Tasks List */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-muted-foreground mb-3">Tasks in this phase:</h4>
              {tasks.length > 0 ? (
                <div className="space-y-2">
                  {tasks.map((task) => (
                    <TaskItem key={task.id} task={task} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Circle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No tasks in this phase yet</p>
                  <Button variant="outline" size="sm" className="mt-2">
                    Add Task
                  </Button>
                </div>
              )}
            </div>

            {/* Dependencies & Timeline */}
            {tasks.length > 0 && (
              <div className="mt-4 p-4 bg-background border rounded-lg">
                <h5 className="font-medium text-sm mb-2">Phase Timeline</h5>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>Start: {formatDate(phase.start_date)}</span>
                  </div>
                  <ArrowDown className="w-4 h-4 rotate-90" />
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>End: {formatDate(phase.end_date)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function TaskItem({ task }) {
  const getStatusIcon = () => {
    switch (task.status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-primary" />;
      case 'in_progress':
        return <Play className="w-4 h-4 text-accent" />;
      default:
        return <Circle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = () => {
    switch (task.status) {
      case 'completed':
        return 'bg-primary/10 border-primary';
      case 'in_progress':
        return 'bg-accent/10 border-accent';
      default:
        return 'bg-muted border-border';
    }
  };

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

  return (
    <div className={`p-3 rounded-lg border ${getStatusColor()}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          {getStatusIcon()}
          <div className="flex-1 min-w-0">
            <h5 className="font-medium text-sm truncate">{task.title}</h5>
            {task.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {task.description}
              </p>
            )}
            
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              {task.estimated_hours && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{task.estimated_hours}h</span>
                </div>
              )}
              
              {task.due_date && (
                <div className={`flex items-center gap-1 ${isOverdue ? 'text-destructive' : ''}`}>
                  <Calendar className="w-3 h-3" />
                  <span>{new Date(task.due_date).toLocaleDateString()}</span>
                  {isOverdue && <AlertTriangle className="w-3 h-3" />}
                </div>
              )}
              
              {task.priority && task.priority !== 'medium' && (
                <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                  {task.priority}
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <Badge 
          variant={task.status === 'completed' ? 'default' : 'secondary'}
          className="text-xs ml-2 flex-shrink-0"
        >
          {task.status.replace('_', ' ')}
        </Badge>
      </div>
    </div>
  );
}

export function WaterfallTimeline({ projectId, initialTasks = [] }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [expandedPhases, setExpandedPhases] = useState(new Set(['requirements']));

  // Define waterfall phases
  const phases = [
    { id: 'requirements', start_date: null, end_date: null },
    { id: 'design', start_date: null, end_date: null },
    { id: 'development', start_date: null, end_date: null },
    { id: 'testing', start_date: null, end_date: null },
    { id: 'deployment', start_date: null, end_date: null },
    { id: 'maintenance', start_date: null, end_date: null }
  ];

  // Group tasks by phase (using tags or custom field)
  const tasksByPhase = phases.reduce((acc, phase) => {
    acc[phase.id] = tasks.filter(task => {
      // Check if task has phase in tags or use heuristics
      const tags = task.tags || [];
      if (tags.includes(phase.id)) return true;
      
      // Heuristic mapping based on title/description keywords
      const text = `${task.title} ${task.description || ''}`.toLowerCase();
      switch (phase.id) {
        case 'requirements':
          return text.includes('requirement') || text.includes('spec') || text.includes('analysis');
        case 'design':
          return text.includes('design') || text.includes('mockup') || text.includes('wireframe');
        case 'development':
          return text.includes('develop') || text.includes('implement') || text.includes('code');
        case 'testing':
          return text.includes('test') || text.includes('qa') || text.includes('bug');
        case 'deployment':
          return text.includes('deploy') || text.includes('release') || text.includes('launch');
        case 'maintenance':
          return text.includes('maintain') || text.includes('support') || text.includes('monitor');
        default:
          return false;
      }
    });
    return acc;
  }, {});

  // Calculate overall project progress
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const overallProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  const togglePhase = (phaseId) => {
    const newExpanded = new Set(expandedPhases);
    if (newExpanded.has(phaseId)) {
      newExpanded.delete(phaseId);
    } else {
      newExpanded.add(phaseId);
    }
    setExpandedPhases(newExpanded);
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
    <div className="space-y-6">
      {/* Project Overview */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="flex flex-wrap items-center gap-2">
                <Milestone className="h-5 w-5 shrink-0" />
                Waterfall Project Timeline
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Sequential development phases with dependencies
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{Math.round(overallProgress)}%</div>
              <div className="text-sm text-muted-foreground">Complete</div>
            </div>
          </div>
          <Progress value={overallProgress} className="h-3 mt-4" />
        </CardHeader>
      </Card>

      {/* Phase Timeline */}
      <ScrollArea className="h-[calc(100dvh-200px)]">
        <div className="space-y-4">
          {phases.map((phase) => (
            <PhaseCard
              key={phase.id}
              phase={phase}
              tasks={tasksByPhase[phase.id] || []}
              isExpanded={expandedPhases.has(phase.id)}
              onToggle={() => togglePhase(phase.id)}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

export default WaterfallTimeline;