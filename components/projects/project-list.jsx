"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProjectForm } from './project-form';
import { 
  FolderOpen, 
  Plus, 
  Calendar, 
  Users, 
  MoreHorizontal,
  Star,
  Archive
} from 'lucide-react';
import Link from 'next/link';

const statusColors = {
  active: 'bg-green-500',
  completed: 'bg-blue-500',
  archived: 'bg-gray-500',
  cancelled: 'bg-red-500'
};

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-blue-500',
  high: 'bg-orange-500', 
  urgent: 'bg-red-500'
};

export function ProjectList({ teamId = null }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [teamId]);

  const fetchProjects = async () => {
    try {
      const url = teamId ? `/api/tasks?teamId=${teamId}&is_project=true` : '/api/tasks';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setProjects(data.tasks?.filter(t => t.is_project) || []);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (projectData) => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...projectData, teamId })
      });

      if (response.ok) {
        await fetchProjects();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return <div className="p-4">Loading projects...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FolderOpen className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
            Projects
          </h1>
          <p className="text-muted-foreground">
            Organize your work into projects
          </p>
        </div>
        <Button 
          onClick={() => setShowForm(true)}
          data-tool-action="create.project"
          aria-label="Create new project"
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Project Form */}
      {showForm && (
        <ProjectForm
          onSubmit={handleCreateProject}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Projects Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                No projects yet. Create your first project to get started!
              </div>
            </CardContent>
          </Card>
        ) : (
          projects.map(project => (
            <Card key={project.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base">
                      <Link 
                        href={`/projects/${project.slug || project.id}`}
                        className="hover:underline"
                      >
                        {project.title}
                      </Link>
                    </CardTitle>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge className={`${statusColors[project.status]} text-white text-xs`}>
                        {project.status}
                      </Badge>
                      <Badge className={`${priorityColors[project.priority]} text-white text-xs`}>
                        {project.priority}
                      </Badge>
                      <Badge variant={project.methodology === 'waterfall' ? 'outline' : 'default'} className="text-xs">
                        {project.methodology}
                      </Badge>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent>
                {project.description && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}
                
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                    {project.due_date && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(project.due_date)}
                      </div>
                    )}
                    {project.team_id && (
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        Team
                      </div>
                    )}
                  </div>
                  <span>Created {formatDate(project.created_at)}</span>
                </div>

                {/* Quick Stats */}
                <div className="mt-4 pt-4 border-t flex justify-between text-xs">
                  <span className="text-muted-foreground">0 tasks</span>
                  <span className="text-muted-foreground">0 members</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}