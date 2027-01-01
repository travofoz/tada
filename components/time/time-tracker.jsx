"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Play, 
  Pause, 
  Square, 
  Clock,
  Timer,
  Calendar,
  DollarSign,
  BarChart3
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function ActiveTimer({ timer, onStop, onPause }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!timer) return;
    
    const startTime = new Date(timer.start_time).getTime();
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  if (!timer) return null;

  const hourlyRate = timer.hourly_rate || 0;
  const currentValue = hourlyRate > 0 ? (elapsed / 3600) * hourlyRate : 0;

  return (
    <Card className="border-green-200 bg-green-50/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
            <span className="text-lg">Active Timer</span>
          </div>
          <Badge variant="outline" className="bg-green-100 text-green-800">
            Running
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Timer Display */}
        <div className="text-center">
          <div className="text-4xl font-mono font-bold text-green-700">
            {formatTime(elapsed)}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {timer.description || timer.task_name || 'No description'}
          </p>
        </div>

        {/* Timer Details */}
        <div className="grid grid-cols-2 gap-4 text-center">
          {hourlyRate > 0 && (
            <div>
              <div className="text-xl font-bold text-green-600">
                ${currentValue.toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground">Current Value</div>
            </div>
          )}
          <div>
            <div className="text-xl font-bold">
              ${hourlyRate.toFixed(2)}/h
            </div>
            <div className="text-xs text-muted-foreground">Rate</div>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onPause}
            className="flex-1"
          >
            <Pause className="h-4 w-4 mr-2" />
            Pause
          </Button>
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={onStop}
            className="flex-1"
          >
            <Square className="h-4 w-4 mr-2" />
            Stop
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TimerControls({ onStart, projects, tasks }) {
  const [description, setDescription] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedTask, setSelectedTask] = useState('');
  const [hourlyRate, setHourlyRate] = useState(50);

  const handleStart = () => {
    if (!description.trim()) return;
    
    onStart({
      description: description.trim(),
      projectId: selectedProject || null,
      taskId: selectedTask || null,
      hourlyRate: parseFloat(hourlyRate) || 0
    });
    
    // Reset form
    setDescription('');
    setSelectedProject('');
    setSelectedTask('');
  };

  const filteredTasks = selectedProject 
    ? tasks.filter(task => task.parent_id === selectedProject)
    : tasks;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Timer className="h-5 w-5" />
          Start Timer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Description</label>
          <Input
            placeholder="What are you working on?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Project</label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger>
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No project</SelectItem>
                {projects.map(project => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Task</label>
            <Select 
              value={selectedTask} 
              onValueChange={setSelectedTask}
              disabled={!selectedProject}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select task" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No task</SelectItem>
                {filteredTasks.map(task => (
                  <SelectItem key={task.id} value={task.id}>
                    {task.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Hourly Rate ($)</label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
          />
        </div>

        <Button 
          onClick={handleStart} 
          disabled={!description.trim()}
          className="w-full"
        >
          <Play className="h-4 w-4 mr-2" />
          Start Timer
        </Button>
      </CardContent>
    </Card>
  );
}

function RecentSessions({ sessions }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Recent Sessions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No time sessions yet
            </p>
          ) : (
            sessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {session.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(session.start_time).toLocaleDateString()}</span>
                    {session.project_title && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                        {session.project_title}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-sm">
                    {formatTime(session.duration)}
                  </div>
                  {session.hourly_rate > 0 && (
                    <div className="text-xs text-muted-foreground">
                      ${((session.duration / 3600) * session.hourly_rate).toFixed(2)}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TimeStats({ stats }) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <Clock className="h-8 w-8 text-blue-600" />
            <div className="text-right">
              <div className="text-2xl font-bold">{formatTime(stats.todayTime)}</div>
              <div className="text-xs text-muted-foreground">Today</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <Calendar className="h-8 w-8 text-green-600" />
            <div className="text-right">
              <div className="text-2xl font-bold">{formatTime(stats.weekTime)}</div>
              <div className="text-xs text-muted-foreground">This Week</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <DollarSign className="h-8 w-8 text-purple-600" />
            <div className="text-right">
              <div className="text-2xl font-bold">${stats.todayEarnings.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">Today</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <BarChart3 className="h-8 w-8 text-orange-600" />
            <div className="text-right">
              <div className="text-2xl font-bold">{stats.avgDaily.toFixed(1)}h</div>
              <div className="text-xs text-muted-foreground">Daily Avg</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function TimeTracker({ userId }) {
  const [activeTimer, setActiveTimer] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    todayTime: 0,
    weekTime: 0,
    todayEarnings: 0,
    avgDaily: 0
  });

  // Load initial data
  useEffect(() => {
    loadActiveTimer();
    loadRecentSessions();
    loadProjects();
    loadTasks();
    loadStats();
  }, [userId]);

  const loadActiveTimer = async () => {
    try {
      const response = await fetch('/api/time/timer');
      if (response.ok) {
        const data = await response.json();
        setActiveTimer(data.timer);
      }
    } catch (error) {
      console.error('Error loading active timer:', error);
    }
  };

  const loadRecentSessions = async () => {
    try {
      const response = await fetch('/api/time/sessions?limit=10');
      if (response.ok) {
        const data = await response.json();
        setRecentSessions(data.sessions || []);
      }
    } catch (error) {
      console.error('Error loading recent sessions:', error);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await fetch('/api/tasks');
      if (response.ok) {
        const data = await response.json();
        setProjects(data.tasks?.filter(t => t.is_project) || []);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadTasks = async () => {
    try {
      const response = await fetch('/api/tasks');
      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch('/api/time/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats || stats);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const startTimer = async (timerData) => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(timerData)
      });
      
      if (response.ok) {
        const data = await response.json();
        setActiveTimer(data.timer);
      }
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  };

  const stopTimer = async () => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'DELETE'
      });
      
      if (response.ok) {
        setActiveTimer(null);
        loadRecentSessions();
        loadStats();
      }
    } catch (error) {
      console.error('Error stopping timer:', error);
    }
  };

  const pauseTimer = async () => {
    // Implement pause functionality if needed
    console.log('Pause functionality not implemented yet');
  };

  return (
    <div className="space-y-6">
      {/* Time Stats */}
      <TimeStats stats={stats} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Timer or Timer Controls */}
        <div>
          {activeTimer ? (
            <ActiveTimer 
              timer={activeTimer} 
              onStop={stopTimer}
              onPause={pauseTimer}
            />
          ) : (
            <TimerControls 
              onStart={startTimer}
              projects={projects}
              tasks={tasks}
            />
          )}
        </div>

        {/* Recent Sessions */}
        <RecentSessions sessions={recentSessions} />
      </div>
    </div>
  );
}

export default TimeTracker;