"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TaskTree } from '@/components/tasks/task-tree';
import { ProjectList } from '@/components/projects/project-list';
import { BoardView } from '@/components/project/board-view';
import { TaskForm } from '@/components/tasks/task-form';
import { Plus, Grid, List, TreePine, Kanban, BarChart3, Calendar } from 'lucide-react';

export function ProjectDashboard() {
  const [showQuickTask, setShowQuickTask] = useState(false);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await fetch('/api/tasks');
      
      if (response.ok) {
        const data = await response.json();
        const allTasks = data.tasks || [];
        setTasks(allTasks);
        setProjects(allTasks.filter(t => t.is_project));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleQuickTaskCreate = async (taskData) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });

      if (response.ok) {
        await fetchData();
        setShowQuickTask(false);
      }
    } catch (error) {
      console.error('Error creating quick task:', error);
    }
  };

  const getProjectStats = () => {
    const activeProjects = projects.filter(p => p.status === 'active').length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    
    return { activeProjects, completedProjects, totalTasks, completedTasks };
  };

  const stats = getProjectStats();

  return (
    <div 
      className="space-y-6"
      role="application"
      aria-label="Project management interface"
      data-tool-context="projects,dashboard"
    >
      {/* Quick Stats & Quick Task */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeProjects}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedProjects} completed
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTasks}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedTasks} completed
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Task completion
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => setShowQuickTask(true)}
              className="w-full"
              size="sm"
              aria-label="Create quick task"
              aria-describedby="Opens form to create a new task quickly"
              data-tool-action="tasks.createQuick"
            >
              <Plus className="h-4 w-4 mr-2" />
              Quick Task
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Task Form */}
      {showQuickTask && (
        <Card>
          <CardHeader>
            <CardTitle>Create Quick Task</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskForm
              onSubmit={handleQuickTaskCreate}
              onCancel={() => setShowQuickTask(false)}
            />
          </CardContent>
        </Card>
      )}

      {/* Main Project Management Interface */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList 
          className="flex w-full justify-start overflow-x-auto md:grid md:grid-cols-6"
          role="tablist"
          aria-label="Project view modes"
          data-tool-context="projects,views"
        >
          <TabsTrigger 
            value="overview" 
            className="flex flex-none items-center gap-2"
            aria-label="Overview view"
            data-tool-action="projects.viewOverview"
          >
            <Grid className="h-4 w-4" aria-hidden="true" />
            Overview
          </TabsTrigger>
          <TabsTrigger 
            value="tree" 
            className="flex flex-none items-center gap-2"
            aria-label="Hierarchical tree view"
            data-tool-action="projects.viewTree"
          >
            <TreePine className="h-4 w-4" aria-hidden="true" />
            Tree View
          </TabsTrigger>
          <TabsTrigger value="board" className="flex flex-none items-center gap-2">
            <Kanban className="h-4 w-4" />
            Board
          </TabsTrigger>
          <TabsTrigger value="list" className="flex flex-none items-center gap-2">
            <List className="h-4 w-4" />
            List View
          </TabsTrigger>
          <TabsTrigger value="timeline" className="flex flex-none items-center gap-2">
            <Calendar className="h-4 w-4" />
            Timeline
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex flex-none items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <ProjectList />
        </TabsContent>

        <TabsContent value="tree">
          <TaskTree />
        </TabsContent>

        <TabsContent value="board">
          <Card>
            <CardContent className="p-3 sm:p-6">
              <BoardView projectId="all" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>All Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {tasks.map(task => (
                    <div key={task.id} className="flex flex-col gap-2 rounded border p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h4 className="break-words font-medium">{task.title}</h4>
                        <p className="break-words text-sm text-muted-foreground">{task.description}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Badge variant="outline" className={`
                          ${task.status === 'completed' ? 'bg-green-500' : 
                            task.status === 'in_progress' ? 'bg-blue-500' : 'bg-gray-500'} text-white
                        `}>
                          {task.status}
                        </Badge>
                        <Badge variant="outline" className={`
                          ${task.priority === 'urgent' ? 'bg-red-500' : 
                            task.priority === 'high' ? 'bg-orange-500' :
                            task.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-500'} text-white
                        `}>
                          {task.priority}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Project Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {tasks.filter(t => t.due_date).sort((a, b) => new Date(a.due_date) - new Date(b.due_date)).map(task => (
                  <div key={task.id} className="flex items-center gap-3 border-l-4 border-blue-500 p-3 sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words font-medium">{task.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        Due: {new Date(task.due_date).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={task.status === 'completed' ? 'default' : 'secondary'} className="shrink-0">
                      {task.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Task Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {['pending', 'in_progress', 'completed', 'cancelled'].map(status => {
                    const count = tasks.filter(t => t.status === status).length;
                    const percentage = tasks.length > 0 ? (count / tasks.length) * 100 : 0;
                    return (
                      <div key={status} className="flex items-center justify-between">
                        <span className="capitalize">{status.replace('_', ' ')}</span>
                        <div className="flex flex-none items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                status === 'completed' ? 'bg-green-500' :
                                status === 'in_progress' ? 'bg-blue-500' :
                                status === 'cancelled' ? 'bg-red-500' : 'bg-gray-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Priority Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {['low', 'medium', 'high', 'urgent'].map(priority => {
                    const count = tasks.filter(t => t.priority === priority).length;
                    const percentage = tasks.length > 0 ? (count / tasks.length) * 100 : 0;
                    return (
                      <div key={priority} className="flex items-center justify-between">
                        <span className="capitalize">{priority}</span>
                        <div className="flex flex-none items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                priority === 'urgent' ? 'bg-red-500' :
                                priority === 'high' ? 'bg-orange-500' :
                                priority === 'medium' ? 'bg-blue-500' : 'bg-gray-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}