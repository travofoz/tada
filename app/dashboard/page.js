import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckSquare, Calendar, Tag, Star, Plus, TrendingUp, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Timer } from '@/components/tasks/timer-widget'
import { ActivityFeed } from '@/components/activity/activity-feed'
import { tadaDb } from '@/lib/database/tada-db'
import Link from 'next/link'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login')
  }

  // Fetch real data from unified task architecture
  const userDb = tadaDb.user(session.user.id)
  const allTasks = userDb.select('tasks', {}).map(task => ({
    ...task,
    tags: JSON.parse(task.tags || '[]'),
    checklist: JSON.parse(task.checklist || '[]'),
    settings: JSON.parse(task.settings || '{}'),
    metadata: JSON.parse(task.metadata || '{}')
  }))
  const projects = allTasks.filter(task => task.is_project)

  // Calculate stats
  const totalTasks = allTasks.filter(task => !task.is_project).length
  const completedTasks = allTasks.filter(task => !task.is_project && task.status === 'completed').length
  const todayTasks = allTasks.filter(task => {
    if (task.is_project || !task.due_date) return false
    const today = new Date().toDateString()
    return new Date(task.due_date).toDateString() === today
  }).length
  const projectCount = projects.length

  // Recent tasks (last 3 completed or updated, excluding projects)
  const recentTasks = allTasks
    .filter(task => !task.is_project)
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 3)

  // Starred tasks (high priority tasks due soon, excluding projects)
  const starredTasks = allTasks
    .filter(task => !task.is_project && task.priority === 'high' && task.status !== 'completed')
    .sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return new Date(a.due_date) - new Date(b.due_date)
    })
    .slice(0, 3)

  return (
    <DashboardLayout 
      title="Dashboard"
      aria-label="Main dashboard with project and task overview"
      data-tool-context="dashboard,overview,tasks,projects"
    >
      <div className="space-y-6">
        {/* Welcome section */}
        <div 
          className="space-y-2"
          role="banner"
          aria-label="Dashboard welcome section"
        >
          <h1 
            className="text-2xl font-bold tracking-tight sm:text-3xl"
            aria-label="Dashboard title"
          >
            Welcome to tada
          </h1>
          <p className="text-muted-foreground">
            Manage your hierarchical tasks and projects with AI assistance.
          </p>
        </div>

        {/* Quick stats */}
        <div 
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
          role="region"
          aria-label="Dashboard statistics overview"
          data-tool-context="dashboard,stats,metrics"
        >
          <Card
            role="status"
            aria-label="Total tasks metric"
            data-tool-context="tasks,count"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
              <CheckSquare className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTasks}</div>
              <p className="text-xs text-muted-foreground">
                Across {projectCount} project{projectCount !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>
          
          <Card
            role="status"
            aria-label="Completed tasks metric"
            data-tool-context="tasks,completed"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completedTasks}</div>
              <p className="text-xs text-muted-foreground">
                {totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}% completion rate
              </p>
            </CardContent>
          </Card>
          
          <Card
            role="status"
            aria-label="Tasks due today metric"
            data-tool-context="tasks,due,today"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Due Today</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todayTasks}</div>
              <p className="text-xs text-muted-foreground">
                Due today
              </p>
            </CardContent>
          </Card>
          
          <Card
            role="status"
            aria-label="Active projects metric"
            data-tool-context="projects,count"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <Tag className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{projectCount}</div>
              <p className="text-xs text-muted-foreground">
                Active projects
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent tasks */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Recent Tasks
              </CardTitle>
              <CardDescription>
                Your latest task activity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {recentTasks.length > 0 ? (
                  recentTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-2 text-sm">
                      <div className={`h-2 w-2 rounded-full ${
                        task.status === 'completed' ? 'bg-green-500' : 
                        task.status === 'in_progress' ? 'bg-yellow-500' : 'bg-blue-500'
                      }`} />
                      <span className="flex-1">{task.title}</span>
                      <span className="text-muted-foreground">
                        {new Date(task.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground text-center py-4">
                    No tasks yet. Create your first task!
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Link href="/projects">
                  <Button 
                    className="w-full" 
                    variant="outline"
                    aria-label="Add new task to project"
                    aria-describedby="Navigate to projects to add hierarchical tasks"
                    data-tool-action="tasks.addNew"
                  >
                    <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                    Add New Task
                  </Button>
                </Link>
                <Link href="/ai/estimation">
                  <Button 
                    className="w-full" 
                    variant="outline"
                    aria-label="AI project estimation tool"
                    aria-describedby="Create projects with AI-generated task breakdowns and time estimates"
                    data-tool-action="ai.estimateProject"
                  >
                    <Zap className="h-4 w-4 mr-2" aria-hidden="true" />
                    AI Estimate Project
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Timer Widget */}
          <Timer />

          {/* Starred tasks */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Starred Tasks
              </CardTitle>
              <CardDescription>
                Your most important tasks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {starredTasks.length > 0 ? (
                  starredTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-2 text-sm">
                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                      <span className="flex-1">{task.title}</span>
                      <span className="text-muted-foreground">
                        {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground text-center py-4">
                    No high priority tasks
                  </div>
                )}
              </div>
              <Button className="w-full" variant="outline">
                View All Starred
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <div className="mt-6">
          <ActivityFeed limit={10} />
        </div>
      </div>
    </DashboardLayout>
  )
}