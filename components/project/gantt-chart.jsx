"use client";

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Calendar,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Filter,
  Download,
  Settings,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  AlertTriangle,
  Clock,
  CheckCircle,
  Circle,
  Users,
  Milestone
} from 'lucide-react';
import { formatISO, addDays, differenceInDays, format, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';

const ZOOM_LEVELS = [
  { key: 'day', label: 'Days', cellWidth: 40, format: 'dd' },
  { key: 'week', label: 'Weeks', cellWidth: 80, format: 'MMM dd' },
  { key: 'month', label: 'Months', cellWidth: 120, format: 'MMM yyyy' },
  { key: 'quarter', label: 'Quarters', cellWidth: 200, format: 'QQQ yyyy' }
];

const TASK_STATUS = {
  'not-started': { color: '#6b7280', icon: Circle, label: 'Not Started' },
  'in-progress': { color: '#3b82f6', icon: Play, label: 'In Progress' },
  'completed': { color: '#10b981', icon: CheckCircle, label: 'Completed' },
  'on-hold': { color: '#f59e0b', icon: Pause, label: 'On Hold' },
  'overdue': { color: '#ef4444', icon: AlertTriangle, label: 'Overdue' },
  'milestone': { color: '#8b5cf6', icon: Milestone, label: 'Milestone' }
};

// Mock data - in real app, this comes from API
const mockTasks = [
  {
    id: '1',
    name: 'Project Planning & Requirements',
    startDate: '2024-01-01',
    endDate: '2024-01-14',
    status: 'completed',
    progress: 100,
    assignee: 'John Doe',
    dependencies: [],
    children: []
  },
  {
    id: '2',
    name: 'Architecture Design',
    startDate: '2024-01-10',
    endDate: '2024-01-28',
    status: 'completed',
    progress: 100,
    assignee: 'Jane Smith',
    dependencies: ['1'],
    children: []
  },
  {
    id: '3',
    name: 'Backend Development',
    startDate: '2024-01-20',
    endDate: '2024-03-15',
    status: 'in-progress',
    progress: 65,
    assignee: 'Mike Johnson',
    dependencies: ['2'],
    children: [
      {
        id: '3a',
        name: 'Database Schema',
        startDate: '2024-01-20',
        endDate: '2024-02-05',
        status: 'completed',
        progress: 100,
        assignee: 'Mike Johnson'
      },
      {
        id: '3b',
        name: 'API Development',
        startDate: '2024-02-01',
        endDate: '2024-02-28',
        status: 'in-progress',
        progress: 80,
        assignee: 'Sarah Wilson'
      },
      {
        id: '3c',
        name: 'Authentication System',
        startDate: '2024-02-15',
        endDate: '2024-03-10',
        status: 'in-progress',
        progress: 45,
        assignee: 'Mike Johnson'
      }
    ]
  },
  {
    id: '4',
    name: 'Frontend Development',
    startDate: '2024-02-01',
    endDate: '2024-03-20',
    status: 'in-progress',
    progress: 40,
    assignee: 'Lisa Chen',
    dependencies: ['2'],
    children: [
      {
        id: '4a',
        name: 'Component Library',
        startDate: '2024-02-01',
        endDate: '2024-02-20',
        status: 'completed',
        progress: 100,
        assignee: 'Lisa Chen'
      },
      {
        id: '4b',
        name: 'Dashboard UI',
        startDate: '2024-02-15',
        endDate: '2024-03-10',
        status: 'in-progress',
        progress: 60,
        assignee: 'Tom Brown'
      },
      {
        id: '4c',
        name: 'Mobile Responsive',
        startDate: '2024-03-01',
        endDate: '2024-03-20',
        status: 'not-started',
        progress: 0,
        assignee: 'Lisa Chen'
      }
    ]
  },
  {
    id: '5',
    name: 'Testing & QA',
    startDate: '2024-03-01',
    endDate: '2024-03-25',
    status: 'not-started',
    progress: 0,
    assignee: 'QA Team',
    dependencies: ['3', '4'],
    children: []
  },
  {
    id: '6',
    name: 'Beta Release',
    startDate: '2024-03-25',
    endDate: '2024-03-25',
    status: 'milestone',
    progress: 0,
    assignee: 'Project Manager',
    dependencies: ['5'],
    children: []
  },
  {
    id: '7',
    name: 'Production Deployment',
    startDate: '2024-03-26',
    endDate: '2024-04-10',
    status: 'not-started',
    progress: 0,
    assignee: 'DevOps Team',
    dependencies: ['6'],
    children: []
  }
];

export function GanttChart({ projectId, tasks = mockTasks }) {
  const [zoomLevel, setZoomLevel] = useState('week');
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [viewStartDate, setViewStartDate] = useState(() => new Date('2024-01-01'));
  const [expandedTasks, setExpandedTasks] = useState(new Set(['3', '4']));
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [scrollPosition, setScrollPosition] = useState({ x: 0, y: 0 });
  const chartRef = useRef(null);
  const containerRef = useRef(null);

  const currentZoom = ZOOM_LEVELS.find(z => z.key === zoomLevel);
  
  // Calculate date range for chart
  const minDate = new Date(Math.min(...tasks.map(t => new Date(t.startDate))));
  const maxDate = new Date(Math.max(...tasks.map(t => new Date(t.endDate))));
  const totalDays = differenceInDays(maxDate, minDate) + 30; // Add some padding
  
  // Generate time periods based on zoom level
  const generateTimePeriods = () => {
    const periods = [];
    let currentDate = viewStartDate;
    const endDate = addDays(viewStartDate, totalDays);
    
    while (currentDate <= endDate) {
      periods.push({
        date: currentDate,
        label: format(currentDate, currentZoom.format),
        width: currentZoom.cellWidth
      });
      
      switch (zoomLevel) {
        case 'day':
          currentDate = addDays(currentDate, 1);
          break;
        case 'week':
          currentDate = addDays(currentDate, 7);
          break;
        case 'month':
          currentDate = addDays(currentDate, 30);
          break;
        case 'quarter':
          currentDate = addDays(currentDate, 90);
          break;
      }
    }
    
    return periods;
  };

  const timePeriods = generateTimePeriods();

  // Flatten tasks with children for rendering
  const flattenTasks = (tasks, level = 0) => {
    const flattened = [];
    
    tasks.forEach(task => {
      flattened.push({ ...task, level });
      
      if (task.children && task.children.length > 0 && expandedTasks.has(task.id)) {
        flattened.push(...flattenTasks(task.children, level + 1));
      }
    });
    
    return flattened;
  };

  const flatTasks = flattenTasks(tasks);

  // Calculate task bar position and width
  const getTaskBarStyle = (task) => {
    const startDiff = differenceInDays(new Date(task.startDate), viewStartDate);
    const duration = differenceInDays(new Date(task.endDate), new Date(task.startDate)) + 1;
    
    const left = startDiff * (currentZoom.cellWidth / (zoomLevel === 'day' ? 1 : zoomLevel === 'week' ? 7 : 30));
    const width = duration * (currentZoom.cellWidth / (zoomLevel === 'day' ? 1 : zoomLevel === 'week' ? 7 : 30));
    
    return {
      left: Math.max(0, left),
      width: Math.max(20, width),
      backgroundColor: TASK_STATUS[task.status]?.color || '#6b7280'
    };
  };

  // Handle mouse events for dragging/panning
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;
    
    if (containerRef.current) {
      containerRef.current.scrollLeft = scrollPosition.x - deltaX;
      containerRef.current.scrollTop = scrollPosition.y - deltaY;
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (containerRef.current) {
      setScrollPosition({
        x: containerRef.current.scrollLeft,
        y: containerRef.current.scrollTop
      });
    }
  };

  const toggleTaskExpansion = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  const zoomIn = () => {
    const currentIndex = ZOOM_LEVELS.findIndex(z => z.key === zoomLevel);
    if (currentIndex > 0) {
      setZoomLevel(ZOOM_LEVELS[currentIndex - 1].key);
    }
  };

  const zoomOut = () => {
    const currentIndex = ZOOM_LEVELS.findIndex(z => z.key === zoomLevel);
    if (currentIndex < ZOOM_LEVELS.length - 1) {
      setZoomLevel(ZOOM_LEVELS[currentIndex + 1].key);
    }
  };

  const resetZoom = () => {
    setZoomLevel('week');
    setViewStartDate(new Date('2024-01-01'));
    if (containerRef.current) {
      containerRef.current.scrollLeft = 0;
      containerRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('mouseleave', handleMouseUp);

    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('mouseleave', handleMouseUp);
    };
  }, [isDragging, dragStart, scrollPosition]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold">Project Timeline</h2>
          <Badge variant="outline">{flatTasks.length} tasks</Badge>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          {/* Zoom Controls */}
          <div className="flex items-center gap-1 border rounded">
            <Button variant="ghost" size="sm" onClick={zoomIn}>
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <Select value={zoomLevel} onValueChange={setZoomLevel}>
              <SelectTrigger className="w-24 h-8 border-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ZOOM_LEVELS.map(zoom => (
                  <SelectItem key={zoom.key} value={zoom.key}>
                    {zoom.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Separator orientation="vertical" className="h-6" />
            <Button variant="ghost" size="sm" onClick={zoomOut}>
              <ZoomOut className="w-4 h-4" />
            </Button>
          </div>

          <Button variant="outline" size="sm" onClick={resetZoom}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset View
          </Button>
          
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
          
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Gantt Chart */}
      <Card className="overflow-hidden">
        <div 
          ref={containerRef}
          className="relative overflow-auto cursor-grab active:cursor-grabbing"
          style={{ maxHeight: '70vh' }}
          onMouseDown={handleMouseDown}
        >
          <div className="flex min-w-max">
            {/* Task Names Column */}
            <div className="w-48 border-r bg-muted/50 sm:w-64 md:w-80">
              {/* Header */}
              <div className="h-12 border-b bg-background flex items-center px-4 font-semibold sticky top-0 z-10">
                Task Name
              </div>
              
              {/* Tasks */}
              {flatTasks.map(task => {
                const StatusIcon = TASK_STATUS[task.status]?.icon || Circle;
                const hasChildren = task.children && task.children.length > 0;
                
                return (
                  <div 
                    key={task.id}
                    className="h-12 border-b flex items-center px-4 hover:bg-muted/50 group"
                    style={{ paddingLeft: `${16 + (task.level * 24)}px` }}
                  >
                    <div className="flex items-center gap-2 flex-1">
                      {hasChildren && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-4 h-4 p-0"
                          onClick={() => toggleTaskExpansion(task.id)}
                        >
                          {expandedTasks.has(task.id) ? (
                            <ChevronLeft className="w-3 h-3 rotate-90" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </Button>
                      )}
                      
                      <StatusIcon 
                        className="w-4 h-4 flex-shrink-0" 
                        style={{ color: TASK_STATUS[task.status]?.color }}
                      />
                      
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{task.name}</div>
                        {task.assignee && (
                          <div className="text-xs text-muted-foreground truncate">
                            {task.assignee}
                          </div>
                        )}
                      </div>
                      
                      <div className="text-xs text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                        {task.progress}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Timeline Column */}
            <div className="flex-1 min-w-max">
              {/* Timeline Header */}
              <div className="h-12 border-b bg-background flex sticky top-0 z-10">
                {timePeriods.slice(0, 50).map((period, index) => (
                  <div 
                    key={index}
                    className="border-r border-muted flex items-center justify-center text-xs font-medium px-2"
                    style={{ width: period.width }}
                  >
                    {period.label}
                  </div>
                ))}
              </div>
              
              {/* Task Bars */}
              <div className="relative">
                {flatTasks.map((task, taskIndex) => (
                  <div key={task.id} className="h-12 border-b relative group">
                    {/* Timeline Grid */}
                    <div className="absolute inset-0 flex">
                      {timePeriods.slice(0, 50).map((period, index) => (
                        <div 
                          key={index}
                          className="border-r border-muted/30"
                          style={{ width: period.width }}
                        />
                      ))}
                    </div>
                    
                    {/* Task Bar */}
                    <div 
                      className="absolute top-2 bottom-2 rounded shadow-sm transition-all hover:shadow-md cursor-pointer group/bar"
                      style={getTaskBarStyle(task)}
                    >
                      {/* Progress Bar */}
                      <div 
                        className="h-full rounded bg-white/20"
                        style={{ width: `${task.progress}%` }}
                      />
                      
                      {/* Task Label */}
                      <div className="absolute inset-0 flex items-center px-2">
                        <span 
                          className="text-xs font-medium text-white truncate"
                          style={{ 
                            textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                            maxWidth: '100%'
                          }}
                        >
                          {task.name}
                        </span>
                      </div>
                      
                      {/* Tooltip on hover */}
                      <div className="absolute bottom-full left-0 mb-2 p-2 bg-black text-white text-xs rounded shadow-lg opacity-0 group-hover/bar:opacity-100 transition-opacity whitespace-nowrap z-20">
                        <div className="font-medium">{task.name}</div>
                        <div>Start: {format(new Date(task.startDate), 'MMM dd, yyyy')}</div>
                        <div>End: {format(new Date(task.endDate), 'MMM dd, yyyy')}</div>
                        <div>Progress: {task.progress}%</div>
                        <div>Assignee: {task.assignee}</div>
                      </div>
                    </div>
                    
                    {/* Dependencies (simplified lines) */}
                    {task.dependencies && task.dependencies.length > 0 && (
                      <div className="absolute left-0 top-6 w-2 h-px bg-blue-400 opacity-60" />
                    )}
                  </div>
                ))}
                
                {/* Today Indicator */}
                <div 
                  className="absolute top-0 bottom-0 w-px bg-red-500 z-10"
                  style={{ 
                    left: differenceInDays(new Date(), viewStartDate) * (currentZoom.cellWidth / (zoomLevel === 'day' ? 1 : zoomLevel === 'week' ? 7 : 30))
                  }}
                >
                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-red-500 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
      
      {/* Legend */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Legend</h3>
          <div className="text-sm text-muted-foreground">
            Drag to pan • Scroll to zoom • Touch-friendly on mobile
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          {Object.entries(TASK_STATUS).map(([key, status]) => {
            const Icon = status.icon;
            return (
              <div key={key} className="flex items-center gap-2">
                <Icon className="w-4 h-4" style={{ color: status.color }} />
                <span className="text-sm">{status.label}</span>
              </div>
            );
          })}
          <div className="flex items-center gap-2">
            <div className="w-4 h-px bg-red-500" />
            <span className="text-sm">Today</span>
          </div>
        </div>
      </Card>
    </div>
  );
}