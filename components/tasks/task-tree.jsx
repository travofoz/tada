"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskForm } from './task-form';
import { Plus, ChevronRight, ChevronDown, Edit3, Trash2, FolderOpen, Folder, FileText, CheckSquare } from 'lucide-react';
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

export function TaskTree() {
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showListForm, setShowListForm] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [expandedItems, setExpandedItems] = useState(new Set());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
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

  const toggleExpanded = (id) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedItems(newExpanded);
  };

  const handleTaskCreate = async (taskData) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });
      if (response.ok) {
        await fetchData();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating task:', error);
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
        await fetchData();
        setShowListForm(false);
      }
    } catch (error) {
      console.error('Error creating list:', error);
    }
  };

  const handleProjectCreate = async (projectData) => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectData)
      });
      if (response.ok) {
        await fetchData();
        setShowProjectForm(false);
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const handleUpdate = async (type, id, updates) => {
    try {
      const response = await fetch(`/api/${type}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        await fetchData();
        setEditingItem(null);
      }
    } catch (error) {
      console.error(`Error updating ${type}:`, error);
    }
  };

  const handleDelete = async (type, id) => {
    if (!confirm(`Delete this ${type}?`)) return;
    try {
      const response = await fetch(`/api/${type}/${id}`, { method: 'DELETE' });
      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error(`Error deleting ${type}:`, error);
    }
  };

  const TaskItem = ({ task, level = 0 }) => {
    const subtasks = tasks.filter(t => t.parent_id === task.id);
    const isExpanded = expandedItems.has(`task-${task.id}`);
    
    return (
      <div className={`ml-${level * 4}`}>
        <div className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded group">
          {subtasks.length > 0 && (
            <button
              onClick={() => toggleExpanded(`task-${task.id}`)}
              className="text-gray-500 hover:text-gray-700"
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          )}
          <CheckSquare className="h-4 w-4 text-blue-500" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{task.title}</span>
              <Badge variant="outline" className={`text-xs ${statusColors[task.status]} text-white`}>
                {task.status}
              </Badge>
              <Badge variant="outline" className={`text-xs ${priorityColors[task.priority]} text-white`}>
                {task.priority}
              </Badge>
            </div>
            {task.description && (
              <p className="text-xs text-gray-500 mt-1">{task.description}</p>
            )}
          </div>
          <div className="opacity-0 group-hover:opacity-100 flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditingItem({ type: 'tasks', id: task.id, data: task })}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete('tasks', task.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {isExpanded && subtasks.map(subtask => (
          <TaskItem key={subtask.id} task={subtask} level={level + 1} />
        ))}
      </div>
    );
  };

  const ListItem = ({ list }) => {
    const listTasks = tasks.filter(t => t.list_id === list.id && !t.parent_id);
    const isExpanded = expandedItems.has(`list-${list.id}`);
    
    return (
      <div className="ml-4">
        <div className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded group">
          <button
            onClick={() => toggleExpanded(`list-${list.id}`)}
            className="text-gray-500 hover:text-gray-700"
          >
            {isExpanded ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
          </button>
          <span className="text-sm font-medium">{list.name}</span>
          <Badge variant="secondary">{listTasks.length}</Badge>
          <div className="opacity-0 group-hover:opacity-100 flex gap-1 ml-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowForm({ listId: list.id, projectId: list.project_id })}
            >
              <Plus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditingItem({ type: 'lists', id: list.id, data: list })}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete('lists', list.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {isExpanded && (
          <div className="ml-4">
            {listTasks.map(task => (
              <TaskItem key={task.id} task={task} level={0} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const ProjectItem = ({ project }) => {
    const projectLists = lists.filter(l => l.project_id === project.id);
    const projectTasks = tasks.filter(t => t.project_id === project.id && !t.list_id && !t.parent_id);
    const isExpanded = expandedItems.has(`project-${project.id}`);
    
    return (
      <div>
        <div className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded group">
          <button
            onClick={() => toggleExpanded(`project-${project.id}`)}
            className="text-gray-500 hover:text-gray-700"
          >
            {isExpanded ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
          </button>
          <span className="text-sm font-semibold">{project.name}</span>
          <Badge variant="secondary">{projectLists.length + projectTasks.length}</Badge>
          <div className="opacity-0 group-hover:opacity-100 flex gap-1 ml-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowListForm({ projectId: project.id })}
            >
              <Folder className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowForm({ projectId: project.id })}
            >
              <Plus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditingItem({ type: 'projects', id: project.id, data: project })}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete('projects', project.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {isExpanded && (
          <div>
            {projectLists.map(list => (
              <ListItem key={list.id} list={list} />
            ))}
            {projectTasks.map(task => (
              <TaskItem key={task.id} task={task} level={1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projects & Tasks</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowProjectForm(true)} variant="outline" size="sm">
            <Folder className="h-4 w-4 mr-2" />
            New Project
          </Button>
          <Button onClick={() => setShowForm(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        </div>
      </div>

      {/* Tree View */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-1">
            {/* Projects */}
            {projects.map(project => (
              <ProjectItem key={project.id} project={project} />
            ))}
            
            {/* Orphaned Lists */}
            {lists.filter(l => !l.project_id).map(list => (
              <ListItem key={list.id} list={list} />
            ))}
            
            {/* Orphaned Tasks */}
            {tasks.filter(t => !t.project_id && !t.list_id && !t.parent_id).map(task => (
              <TaskItem key={task.id} task={task} level={0} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Forms */}
      {showProjectForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Project</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input placeholder="Project name" id="project-name" />
              <Input placeholder="Description" id="project-desc" />
              <div className="flex gap-2">
                <Button onClick={() => {
                  const name = document.getElementById('project-name').value;
                  const description = document.getElementById('project-desc').value;
                  if (name) handleProjectCreate({ name, description });
                }}>
                  Create
                </Button>
                <Button variant="outline" onClick={() => setShowProjectForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showListForm && (
        <Card>
          <CardHeader>
            <CardTitle>New List</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input placeholder="List name" id="list-name" />
              <Input placeholder="Description" id="list-desc" />
              <div className="flex gap-2">
                <Button onClick={() => {
                  const name = document.getElementById('list-name').value;
                  const description = document.getElementById('list-desc').value;
                  if (name) handleListCreate({ 
                    name, 
                    description,
                    projectId: showListForm.projectId
                  });
                }}>
                  Create
                </Button>
                <Button variant="outline" onClick={() => setShowListForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <TaskForm
          onSubmit={(taskData) => handleTaskCreate({
            ...taskData,
            projectId: showForm.projectId,
            listId: showForm.listId
          })}
          onCancel={() => setShowForm(false)}
        />
      )}

      {editingItem && (
        <TaskForm
          task={editingItem.data}
          onSubmit={(updates) => handleUpdate(editingItem.type, editingItem.id, updates)}
          onCancel={() => setEditingItem(null)}
          isEditing
        />
      )}
    </div>
  );
}