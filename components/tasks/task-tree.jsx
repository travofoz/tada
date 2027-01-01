"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskForm } from './task-form';
import { Plus, ChevronRight, ChevronDown, Edit3, Trash2, FolderOpen, Folder, FileText, CheckSquare, Move, GripVertical } from 'lucide-react';
import { Input } from '@/components/ui/input';

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-blue-500',  
  high: 'bg-orange-500',
  urgent: 'bg-red-500'
};

const statusColors = {
  pending: 'bg-gray-500',
  not_started: 'bg-gray-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500',
  blocked: 'bg-red-500',
  archived: 'bg-gray-400'
};

export function TaskTree() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [expandedItems, setExpandedItems] = useState(new Set());
  const [draggedTask, setDraggedTask] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await fetch('/api/tasks');
      
      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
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

  const handleSubtaskCreate = async (parentId, taskData) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...taskData, parent_id: parentId })
      });
      if (response.ok) {
        await fetchData();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating subtask:', error);
    }
  };

  const handleProjectCreate = async (projectData) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...projectData, is_project: true })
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
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        await fetchData();
        setEditingItem(null);
      }
    } catch (error) {
      console.error(`Error updating task:`, error);
    }
  };

  const handleDelete = async (type, id) => {
    const task = tasks.find(t => t.id === id);
    const itemType = task?.is_project ? 'project (and all tasks)' : 'task (and all subtasks)';
    if (!confirm(`Delete this ${itemType}?`)) return;
    try {
      const response = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error(`Error deleting task:`, error);
    }
  };

  const handleTaskMove = async (taskId, newPosition, newParentId) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/position`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position: newPosition, newParentId })
      });
      if (response.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error moving task:', error);
    }
  };

  const TaskItem = ({ task, level = 0, projectId }) => {
    const subtasks = tasks.filter(t => t.parent_id === task.id);
    const isExpanded = expandedItems.has(`task-${task.id}`);
    const isDragging = draggedTask?.id === task.id;
    const completedSubtasks = subtasks.filter(t => t.status === 'completed').length;
    const progress = subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0;
    
    const handleDragStart = (e) => {
      setDraggedTask(task);
      e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e) => {
      e.preventDefault();
      if (draggedTask && draggedTask.id !== task.id) {
        // Drop as sibling of this task
        const siblingTasks = tasks.filter(t => t.parent_id === task.parent_id);
        const targetIndex = siblingTasks.findIndex(t => t.id === task.id);
        handleTaskMove(draggedTask.id, targetIndex + 1, task.parent_id);
      }
      setDraggedTask(null);
    };
    
    return (
      <div 
        className={`${isDragging ? 'opacity-50' : ''}`}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div 
          className="group flex items-start gap-1.5 rounded border-l-2 border-transparent p-2 hover:border-blue-200 hover:bg-gray-50 sm:ml-[calc(var(--tree-level)*16px)] sm:items-center sm:gap-2 ml-[min(calc(var(--tree-level)*16px),3rem)]"
          style={{ '--tree-level': level }}
        >
          <div className="flex items-center gap-1">
            {subtasks.length > 0 && (
              <button
                onClick={() => toggleExpanded(`task-${task.id}`)}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
            )}
            <GripVertical className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 cursor-grab" />
            <CheckSquare className={`h-4 w-4 ${task.status === 'completed' ? 'text-green-500' : 'text-blue-500'}`} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className={`break-words text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-500' : ''}`}>
                {task.title}
              </span>
              <Badge 
                variant="outline" 
                className={`text-xs text-white border-0 ${statusColors[task.status]}`}
              >
                {task.status.replace('_', ' ')}
              </Badge>
              <Badge 
                variant="outline" 
                className={`text-xs text-white border-0 ${priorityColors[task.priority]}`}
              >
                {task.priority}
              </Badge>
              {subtasks.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {completedSubtasks}/{subtasks.length} ({progress}%)
                </Badge>
              )}
            </div>
            
            {task.description && (
              <p className="text-xs text-gray-500 mt-1 truncate">{task.description}</p>
            )}
            
            {subtasks.length > 0 && (
              <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full transition-all" 
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            )}
          </div>

          <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setShowForm({ parentId: task.id })}
              title="Add subtask"
            >
              <Plus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setEditingItem({ type: 'tasks', id: task.id, data: task })}
              title="Edit task"
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handleDelete('tasks', task.id)}
              title="Delete task and all subtasks"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {isExpanded && subtasks.map(subtask => (
          <TaskItem key={subtask.id} task={subtask} level={level + 1} projectId={projectId} />
        ))}
      </div>
    );
  };

  const ProjectItem = ({ project }) => {
    const projectTasks = tasks.filter(t => t.parent_id === project.id && !t.is_project);
    const allProjectTasks = tasks.filter(t => t.parent_id === project.id);
    const completedTasks = allProjectTasks.filter(t => t.status === 'completed').length;
    const isExpanded = expandedItems.has(`project-${project.id}`);
    const progress = allProjectTasks.length > 0 ? Math.round((completedTasks / allProjectTasks.length) * 100) : 0;
    
    return (
      <div className="mb-4">
        <div className="group flex items-start gap-2 rounded-lg border border-gray-200 p-2 hover:bg-gray-50 sm:items-center sm:gap-3 sm:p-3">
          <button
            onClick={() => toggleExpanded(`project-${project.id}`)}
            className="text-gray-500 hover:text-gray-700 p-1"
          >
            {isExpanded ? <FolderOpen className="h-5 w-5" /> : <Folder className="h-5 w-5" />}
          </button>
          
          <div 
            className="w-4 h-4 rounded-full flex-shrink-0" 
            style={{ backgroundColor: project.color || '#3b82f6' }}
          />
          
          <div className="flex-1 min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="break-words text-base font-semibold">{project.title}</span>
              <Badge variant="secondary" className="text-xs">
                {projectTasks.length} tasks
              </Badge>
              <Badge variant="outline" className="text-xs">
                {progress}% complete
              </Badge>
              <Badge 
                variant={project.status === 'active' ? 'default' : 'secondary'}
                className="text-xs"
              >
                {project.status}
              </Badge>
            </div>
            {project.description && (
              <p className="text-sm text-gray-600 truncate">{project.description}</p>
            )}
            {allProjectTasks.length > 0 && (
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all" 
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            )}
          </div>

          <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setShowForm({ projectId: project.id })}
              title="Add root task"
            >
              <Plus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setEditingItem({ type: 'tasks', id: project.id, data: project })}
              title="Edit project"
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handleDelete('tasks', project.id)}
              title="Delete project and all tasks"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {isExpanded && projectTasks.length > 0 && (
          <div className="mt-2 ml-2 border-l-2 border-gray-100 pl-2 sm:ml-4 sm:pl-4">
            {projectTasks.map(task => (
              <TaskItem key={task.id} task={task} level={0} projectId={project.id} />
            ))}
          </div>
        )}
        
        {isExpanded && projectTasks.length === 0 && (
          <div className="mt-2 ml-8 py-4 text-center">
            <p className="text-sm text-gray-500">No tasks in this project yet</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowForm({ projectId: project.id })}
              className="mt-2"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add First Task
            </Button>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-3xl">Projects & Tasks</h1>
          <p className="text-muted-foreground">Hierarchical task management across all projects</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setShowProjectForm(true)} variant="outline" size="sm">
            <Folder className="h-4 w-4 mr-2" />
            New Project
          </Button>
          <Button onClick={() => setShowForm({})} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Quick Task
          </Button>
        </div>
      </div>

      {/* Tree View */}
      <div className="space-y-2">
        {tasks.filter(t => t.is_project).length > 0 ? (
          tasks.filter(t => t.is_project).map(project => (
            <ProjectItem key={project.id} project={project} />
          ))
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <FolderOpen className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No Projects Yet</h3>
              <p className="text-muted-foreground mb-4">Create your first project to start organizing tasks hierarchically</p>
              <Button onClick={() => setShowProjectForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Project
              </Button>
            </CardContent>
          </Card>
        )}
        
        {/* Orphaned Tasks (tasks without projects) */}
        {tasks.filter(t => !t.parent_id && !t.is_project).length > 0 && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Unassigned Tasks
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tasks.filter(t => !t.parent_id && !t.is_project).map(task => (
                <TaskItem key={task.id} task={task} level={0} projectId={null} />
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Forms */}
      {showProjectForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Project</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input placeholder="Project name" id="project-name" />
              <Input placeholder="Project description" id="project-desc" />
              <Input placeholder="Project color" id="project-color" defaultValue="#3b82f6" type="color" />
              <div className="flex gap-2">
                <Button onClick={() => {
                  const name = document.getElementById('project-name').value;
                  const description = document.getElementById('project-desc').value;
                  const color = document.getElementById('project-color').value;
                  if (name) handleProjectCreate({ title: name, description, color });
                }}>
                  Create Project
                </Button>
                <Button variant="outline" onClick={() => setShowProjectForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <TaskForm
          onSubmit={(taskData) => {
            if (showForm.parentId) {
              // Creating subtask
              handleSubtaskCreate(showForm.parentId, taskData);
            } else {
              // Creating root task
              handleTaskCreate({
                ...taskData,
                parent_id: showForm.projectId || showForm.parentId
              });
            }
          }}
          onCancel={() => setShowForm(false)}
          parentTask={showForm.parentId ? tasks.find(t => t.id === showForm.parentId) : null}
          projectId={showForm.projectId}
        />
      )}

      {editingItem && (
        <TaskForm
          task={editingItem.data}
          onSubmit={(updates) => handleUpdate('tasks', editingItem.id, updates)}
          onCancel={() => setEditingItem(null)}
          isEditing
        />
      )}
    </div>
  );
}