"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  GitBranch, 
  AlertTriangle, 
  Clock, 
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  ArrowRight,
  Link,
  Unlink
} from 'lucide-react';

export function TaskDependencies({ taskId, projectId }) {
  const [dependencies, setDependencies] = useState([]);
  const [blockedBy, setBlockedBy] = useState([]);
  const [availableTasks, setAvailableTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingDependency, setAddingDependency] = useState(false);

  useEffect(() => {
    fetchDependencies();
    fetchAvailableTasks();
  }, [taskId, projectId]);

  const fetchDependencies = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/dependencies`);
      if (response.ok) {
        const data = await response.json();
        setDependencies(data.dependencies || []);
        setBlockedBy(data.blockedBy || []);
      }
    } catch (error) {
      console.error('Failed to fetch dependencies:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableTasks = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/tasks`);
      if (response.ok) {
        const data = await response.json();
        setAvailableTasks(data.tasks.filter(t => t.id !== taskId));
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  };

  const addDependency = async (dependsOnTaskId, type = 'blocks') => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/dependencies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dependsOnTaskId,
          type
        })
      });

      if (response.ok) {
        fetchDependencies();
        setAddingDependency(false);
      }
    } catch (error) {
      console.error('Failed to add dependency:', error);
    }
  };

  const removeDependency = async (dependencyId) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/dependencies/${dependencyId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchDependencies();
      }
    } catch (error) {
      console.error('Failed to remove dependency:', error);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-primary" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-accent" />;
      case 'blocked':
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getBlockingStatus = () => {
    if (blockedBy.length === 0) return 'ready';
    const incompleteDeps = blockedBy.filter(dep => dep.status !== 'completed');
    return incompleteDeps.length === 0 ? 'ready' : 'blocked';
  };

  const blockingStatus = getBlockingStatus();

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-1/4 mb-4"></div>
            <div className="space-y-2">
              <div className="h-8 bg-muted rounded"></div>
              <div className="h-8 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Task Status Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Task Dependencies
            <Badge 
              variant={blockingStatus === 'ready' ? 'default' : 'destructive'}
              className="ml-auto"
            >
              {blockingStatus === 'ready' ? 'Ready to Start' : 'Blocked'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <ArrowRight className="h-4 w-4" />
                This task blocks ({dependencies.length})
              </h4>
              <p className="text-sm text-muted-foreground">
                Tasks that cannot start until this one completes
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <ArrowRight className="h-4 w-4 rotate-180" />
                Blocked by ({blockedBy.length})
              </h4>
              <p className="text-sm text-muted-foreground">
                Tasks that must complete before this one can start
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Blocked By Section */}
      {blockedBy.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Blocked By
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {blockedBy.map((dep) => (
                <div key={dep.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(dep.status)}
                    <div>
                      <p className="font-medium">{dep.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {dep.status === 'completed' ? 'Completed' : 'In Progress'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={dep.status === 'completed' ? 'default' : 'secondary'}>
                      {dep.priority}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDependency(dep.dependencyId)}
                    >
                      <Unlink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dependencies Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link className="h-5 w-5" />
              This Task Blocks
            </div>
            
            <Dialog open={addingDependency} onOpenChange={setAddingDependency}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Dependency
                </Button>
              </DialogTrigger>
              
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Task Dependency</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Task to Block</label>
                    <Select onValueChange={(taskId) => addDependency(taskId)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a task..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTasks
                          .filter(task => !dependencies.some(dep => dep.id === task.id))
                          .map(task => (
                          <SelectItem key={task.id} value={task.id}>
                            <div className="flex items-center gap-2">
                              {getStatusIcon(task.status)}
                              <span>{task.title}</span>
                              <Badge variant="outline" className="ml-auto">
                                {task.priority}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <p className="text-sm text-muted-foreground">
                    The selected task will not be able to start until this task is completed.
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          {dependencies.length === 0 ? (
            <div className="text-center py-8">
              <GitBranch className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">This task doesn't block any other tasks</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add dependencies to create task relationships
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dependencies.map((dep) => (
                <div key={dep.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(dep.status)}
                    <div>
                      <p className="font-medium">{dep.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Cannot start until this task completes
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={dep.status === 'pending' ? 'secondary' : 'default'}>
                      {dep.priority}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDependency(dep.dependencyId)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dependency Chain Visualization */}
      {(dependencies.length > 0 || blockedBy.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Dependency Chain
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Upstream dependencies */}
              {blockedBy.map((dep, index) => (
                <div key={`blocked-${dep.id}`} className="flex items-center gap-3">
                  <div className="text-center">
                    <div className="w-3 h-3 rounded-full bg-destructive"></div>
                    {index < blockedBy.length - 1 && (
                      <div className="w-0.5 h-6 bg-border mx-auto mt-1"></div>
                    )}
                  </div>
                  <div className="flex-1 p-2 border rounded bg-muted/30">
                    <p className="text-sm font-medium">{dep.title}</p>
                    <p className="text-xs text-muted-foreground">Blocks current task</p>
                  </div>
                </div>
              ))}
              
              {/* Current task */}
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <div className="flex-1 p-3 border-2 border-primary rounded bg-primary/10">
                  <p className="font-medium">Current Task</p>
                  <p className="text-sm text-muted-foreground">
                    {blockingStatus === 'ready' ? 'Ready to proceed' : 'Waiting for dependencies'}
                  </p>
                </div>
              </div>
              
              {/* Downstream dependencies */}
              {dependencies.map((dep, index) => (
                <div key={`depends-${dep.id}`} className="flex items-center gap-3">
                  <div className="text-center">
                    <div className="w-3 h-3 rounded-full bg-accent"></div>
                    {index < dependencies.length - 1 && (
                      <div className="w-0.5 h-6 bg-border mx-auto mt-1"></div>
                    )}
                  </div>
                  <div className="flex-1 p-2 border rounded bg-muted/30">
                    <p className="text-sm font-medium">{dep.title}</p>
                    <p className="text-xs text-muted-foreground">Blocked by current task</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}