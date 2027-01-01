import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Archive, CheckCircle, Calendar, Search, Filter, Download, Trash2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { tadaDb } from '@/lib/database/tada-db'
import Link from 'next/link'

/**
 * Archive dashboard page showing completed and archived tasks
 * @returns {JSX.Element} Archive dashboard page
 */
export default async function ArchivePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Validate user session and ID
  if (!session.user?.id) {
    throw new Error('Invalid user session: missing user ID')
  }

  // Fetch completed and archived tasks from unified architecture
  const userDb = tadaDb.user(session.user.id)
  const allTasks = userDb.select('tasks', {})
    .filter(task => !task.is_project && (task.status === 'completed' || task.status === 'archived'))
    .map(task => ({
      ...task,
      tags: JSON.parse(task.tags || '[]'),
      checklist: JSON.parse(task.checklist || '[]'),
      settings: JSON.parse(task.settings || '{}'),
      metadata: JSON.parse(task.metadata || '{}'),
      completed_at: task.completed_at ? new Date(task.completed_at) : null,
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at)
    }))
    .sort((a, b) => (b.completed_at || b.updated_at) - (a.completed_at || a.updated_at))

  // Get projects for reference
  const projects = userDb.select('tasks', {})
    .filter(task => task.is_project)
    .reduce((acc, project) => {
      acc[project.id] = project.title
      return acc
    }, {})

  // Statistics
  const totalArchived = allTasks.length
  const completedTasks = allTasks.filter(task => task.status === 'completed')
  const archivedTasks = allTasks.filter(task => task.status === 'archived')

  // Group by completion date
  const today = new Date()
  const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

  const recentlyCompleted = allTasks.filter(task =>
    task.completed_at && task.completed_at >= thisWeek
  )
  const thisMonthCompleted = allTasks.filter(task =>
    task.completed_at && task.completed_at >= thisMonth
  )

  /**
   * Get priority badge variant based on priority level
   * @param {string} priority - Task priority
   * @returns {string} Badge variant
   */
  const getPriorityVariant = (priority) => {
    switch (priority) {
      case 'urgent': return 'destructive'
      case 'high': return 'default'
      case 'medium': return 'secondary'
      case 'low': return 'outline'
      default: return 'secondary'
    }
  }

  /**
   * Format date for display
   * @param {Date} date - Date to format
   * @returns {string} Formatted date string
   */
  const formatDate = (date) => {
    if (!date) return 'Unknown'
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  /**
   * Get relative time string
   * @param {Date} date - Date to format
   * @returns {string} Relative time string
   */
  const getRelativeTime = (date) => {
    if (!date) return 'Unknown'
    const now = new Date()
    const diffMs = now - date
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return `${Math.floor(diffDays / 30)} months ago`
  }

  /**
   * Render task item
   * @param {Object} task - Task object
   * @returns {JSX.Element} Task item component
   */
  const TaskItem = ({ task }) => (
    <div
      className="flex items-center gap-3 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
      role="article"
      aria-label={`Archived task: ${task.title}`}
    >
      <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-medium text-sm truncate">{task.title}</h3>
          <Badge variant={getPriorityVariant(task.priority)} className="text-xs">
            {task.priority}
          </Badge>
          {task.status === 'archived' && (
            <Badge variant="outline" className="text-xs">
              Archived
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span>Completed {getRelativeTime(task.completed_at)}</span>
          </div>

          {task.parent_id && projects[task.parent_id] && (
            <div className="flex items-center gap-1">
              <span>•</span>
              <span>{projects[task.parent_id]}</span>
            </div>
          )}

          {task.tags.length > 0 && (
            <div className="flex items-center gap-1">
              <span>•</span>
              <span>{task.tags.join(', ')}</span>
            </div>
          )}
        </div>

        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {task.description}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Restore task">
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Delete permanently">
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  )

  return (
    <DashboardLayout
      title="Archive"
      aria-label="Archived and completed tasks"
      data-tool-context="archive,completed,tasks,history"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Archive</h1>
          <p className="text-muted-foreground">
            Browse your completed and archived tasks
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Archived</CardTitle>
              <Archive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalArchived}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{recentlyCompleted.length}</div>
              <p className="text-xs text-muted-foreground">Recently completed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <Calendar className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{thisMonthCompleted.length}</div>
              <p className="text-xs text-muted-foreground">Monthly completed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Archived</CardTitle>
              <Archive className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{archivedTasks.length}</div>
              <p className="text-xs text-muted-foreground">Manually archived</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search archived tasks..."
                    className="pl-9"
                  />
                </div>
              </div>
              <Select defaultValue="all">
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="recent">
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Most Recent</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="priority">By Priority</SelectItem>
                  <SelectItem value="project">By Project</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Task List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Archived Tasks
              </span>
              <Badge variant="outline">{allTasks.length} tasks</Badge>
            </CardTitle>
            <CardDescription>
              Your completed and archived tasks, sorted by completion date
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {allTasks.length > 0 ? (
              allTasks.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))
            ) : (
              <div className="text-center py-12">
                <Archive className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No archived tasks</h3>
                <p className="text-muted-foreground mb-4">
                  Completed tasks will appear here automatically
                </p>
                <Link href="/projects">
                  <Button>
                    Start Working on Tasks
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3 pt-6">
          <Button variant="outline" className="gap-2">
            <Archive className="h-4 w-4" />
            Archive Selected
          </Button>
          <Button variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Restore Selected
          </Button>
          <Button variant="destructive" className="gap-2">
            <Trash2 className="h-4 w-4" />
            Delete Selected
          </Button>
          <div className="ml-auto">
            <Link href="/dashboard">
              <Button variant="outline" className="gap-2">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}