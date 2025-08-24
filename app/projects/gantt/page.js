import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { database } from '@/lib/database/db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { GanttChart } from '@/components/project/gantt-chart'
import { BarChart3, Calendar, Clock, FolderOpen } from 'lucide-react'
import Link from 'next/link'

export default async function ProjectGanttPage({ searchParams }) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  const { projectId } = await searchParams || {}

  // Get all projects for the user
  const projects = database.select(
    'SELECT * FROM projects WHERE owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?) ORDER BY created_at DESC',
    [session.user.id, session.user.id]
  )

  // Get selected project or default to first one
  const selectedProject = projectId 
    ? projects.find(p => p.id === projectId) || projects[0]
    : projects[0]

  if (!selectedProject) {
    return (
      <DashboardLayout title="Gantt View">
        <div className="space-y-6">
          <div className="text-center py-12">
            <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No Projects Found</h3>
            <p className="text-muted-foreground mb-4">Create a project to view it in Gantt chart format</p>
            <Button asChild>
              <Link href="/projects">Create Project</Link>
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Get project tasks and lists
  const tasks = database.select(
    `SELECT t.*, l.name as list_name, l.phase_order 
     FROM todos t 
     LEFT JOIN lists l ON t.list_id = l.id 
     WHERE t.project_id = ? 
     ORDER BY l.phase_order, l.position, t.created_at`,
    [selectedProject.id]
  )

  const lists = database.select(
    selectedProject.methodology === 'waterfall' 
      ? 'SELECT * FROM lists WHERE project_id = ? ORDER BY phase_order, position, created_at'
      : 'SELECT * FROM lists WHERE project_id = ? ORDER BY position, created_at',
    [selectedProject.id]
  )

  // Calculate project stats
  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.status === 'completed').length
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return (
    <DashboardLayout title="Gantt View">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <BarChart3 className="h-8 w-8" />
              Gantt Timeline View
            </h1>
            <p className="text-muted-foreground">Project timelines, dependencies, and progress visualization</p>
          </div>
          
          {/* Project Selector */}
          {projects.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Project:</span>
              <Select value={selectedProject.id} onValueChange={(value) => {
                window.location.href = `/projects/gantt?projectId=${value}`
              }}>
                <SelectTrigger className="w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: project.color }}
                        />
                        {project.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Project Info */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div 
                  className="w-4 h-4 rounded-full" 
                  style={{ backgroundColor: selectedProject.color }}
                />
                <div>
                  <CardTitle>{selectedProject.name}</CardTitle>
                  <CardDescription>{selectedProject.description}</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={selectedProject.methodology === 'waterfall' ? 'outline' : 'default'}>
                  {selectedProject.methodology}
                </Badge>
                <Badge variant={selectedProject.status === 'active' ? 'default' : 'secondary'}>
                  {selectedProject.status}
                </Badge>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/projects/${selectedProject.id}`}>View Details</Link>
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Project Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completionPercentage}%</div>
              <p className="text-sm text-muted-foreground">
                {completedTasks}/{totalTasks} tasks completed
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                In Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inProgressTasks}</div>
              <p className="text-sm text-muted-foreground">tasks active</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {selectedProject.methodology === 'waterfall' ? 'Phases' : 'Lists'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lists.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Due Date
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                {selectedProject.due_date 
                  ? new Date(selectedProject.due_date).toLocaleDateString()
                  : 'Not set'
                }
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Gantt Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Project Timeline
            </CardTitle>
            <CardDescription>
              {selectedProject.methodology === 'waterfall' 
                ? 'Sequential phases with dependencies and timeline'
                : 'Task timelines and dependencies across lists'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <GanttChart 
              projectId={selectedProject.id} 
              methodology={selectedProject.methodology}
              tasks={tasks}
              lists={lists}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}