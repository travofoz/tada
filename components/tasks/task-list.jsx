"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskForm } from './task-form';
import { Plus, Filter, Search, GripVertical, Edit3, Trash2, ChevronRight, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';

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

export function TaskList() {
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showListForm, setShowListForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editingList, setEditingList] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedTasks, setExpandedTasks] = useState(new Set());
  
  // Navigation state
  const [currentView, setCurrentView] = useState('projects'); // 'projects', 'lists', 'tasks'
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedList, setSelectedList] = useState(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const [tasksResponse, listsResponse, projectsResponse] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/lists'),
        fetch('/api/projects')
      ]);
      
      if (tasksResponse.ok) {
        const tasksData = await tasksResponse.json();
        const listsData = listsResponse.ok ? await listsResponse.json() : { lists: [] };
        const projectsData = projectsResponse.ok ? await projectsResponse.json() : { projects: [] };
        
        setTasks(tasksData.tasks || []);
        setLists(listsData.lists || []);
        setProjects(projectsData.projects || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskCreate = async (taskData) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });

      if (response.ok) {
        await fetchTasks(); // Refresh list
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleTaskUpdate = async (taskId, updates) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        await fetchTasks(); // Refresh list
        setEditingTask(null);
      }
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleTaskDelete = async (taskId) => {
    if (!confirm('Delete this task?')) return;

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await fetchTasks();
      }
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const handleListCreate = async (listData) => {
    try {
      const response = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(listData)
      });

      if (response.ok) {
        await fetchTasks();
        setShowListForm(false);
      }
    } catch (error) {
      console.error('Error creating list:', error);
    }
  };

  const handleListUpdate = async (listId, updates) => {
    try {
      const response = await fetch(`/api/lists/${listId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        await fetchTasks();
        setEditingList(null);
      }
    } catch (error) {
      console.error('Error updating list:', error);
    }
  };

  const handleListDelete = async (listId) => {
    if (!confirm('Delete this list and all its tasks?')) return;

    try {
      const response = await fetch(`/api/lists/${listId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await fetchTasks();
      }
    } catch (error) {
      console.error('Error deleting list:', error);
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Group tasks by list
  const tasksByList = filteredTasks.reduce((acc, task) => {
    const listId = task.list_id || 'no-list';
    if (!acc[listId]) {
      acc[listId] = [];
    }
    acc[listId].push(task);
    return acc;
  }, {});

  // Helper functions
  const toggleTaskExpansion = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  const getSubtasks = (parentId) => {
    return filteredTasks.filter(task => task.parent_id === parentId);
  };

  const getProjectName = (projectId) => {
    return projects.find(p => p.id === projectId)?.name || 'No Project';
  };

  const getListName = (listId) => {
    return lists.find(l => l.id === listId)?.name || 'No List';
  };

  // Task Card Component
  const TaskCard = ({ task, subtasks = [] }) => (
    <div className="bg-white border border-border/50 rounded-lg p-3 mb-2 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 flex-1">
          {subtasks.length > 0 && (
            <button
              onClick={() => toggleTaskExpansion(task.id)}
              className="text-gray-500 hover:text-gray-700"
            >
              {expandedTasks.has(task.id) ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          )}
          <div className="flex-1">
            <h4 className="font-medium text-sm">{task.title}</h4>
            {task.description && (
              <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Badge variant="outline" className={`text-xs ${statusColors[task.status]} text-white`}>
            {task.status}
          </Badge>
          <Badge variant="outline" className={`text-xs ${priorityColors[task.priority]} text-white`}>
            {task.priority}
          </Badge>
        </div>
      </div>
      
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          {task.project_id && (
            <span>📁 {getProjectName(task.project_id)}</span>
          )}
          {task.due_date && (
            <span>📅 {new Date(task.due_date).toLocaleDateString()}</span>
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setEditingTask(task.id)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <Edit3 className="h-3 w-3" />
          </button>
          <button
            onClick={() => handleTaskDelete(task.id)}
            className="p-1 hover:bg-red-100 text-red-600 rounded"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Subtasks */}
      {expandedTasks.has(task.id) && subtasks.length > 0 && (
        <div className="mt-3 ml-4 space-y-2 border-l-2 border-gray-200 pl-3">
          {subtasks.map(subtask => (
            <TaskCard key={subtask.id} task={subtask} subtasks={getSubtasks(subtask.id)} />
          ))}
        </div>
      )}

      {/* Inline editing */}
      {editingTask === task.id && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <TaskForm
            task={task}
            onSubmit={(updates) => handleTaskUpdate(task.id, updates)}
            onCancel={() => setEditingTask(null)}
            isEditing
          />
        </div>
      )}
    </div>
  );

  if (loading) {
    return <div className="p-4">Loading tasks...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Task
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <Input
                  placeholder="Search tasks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              {['all', 'pending', 'in_progress', 'completed'].map(status => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'all' ? 'All' : status.replace('_', ' ')}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Task Form */}
      {showForm && (
        <TaskForm
          onSubmit={handleTaskCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Task List grouped by Project */}
      <div className="space-y-6">
        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                {searchTerm || statusFilter !== 'all' ? 'No tasks match your filters' : 'No tasks yet'}
              </div>
            </CardContent>
          </Card>
        ) : (
          Object.entries(tasksByProject).map(([projectName, projectTasks]) => (
            <Card key={projectName}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{projectName}</span>
                  <Badge variant="secondary">{projectTasks.length} tasks</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {projectTasks.map(task => (
                    <div key={task.id} className="border border-border/50 rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-medium">{task.title}</h4>
                            <Badge variant="outline" className={`${statusColors[task.status]} text-white`}>
                              {task.status}
                            </Badge>
                            <Badge variant="outline" className={`${priorityColors[task.priority]} text-white`}>
                              {task.priority}
                            </Badge>
                          </div>
                          {task.description && (
                            <p className="text-sm text-muted-foreground mb-2">{task.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {task.listName && task.listName !== 'No List' && (
                              <span>📋 {task.listName}</span>
                            )}
                            {task.due_date && (
                              <span>📅 {new Date(task.due_date).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingTask(task.id)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTaskDelete(task.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      
                      {editingTask === task.id && (
                        <div className="mt-3 pt-3 border-t border-border/50">
                          <TaskForm
                            task={task}
                            onSubmit={(updates) => handleTaskUpdate(task.id, updates)}
                            onCancel={() => setEditingTask(null)}
                            isEditing
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}