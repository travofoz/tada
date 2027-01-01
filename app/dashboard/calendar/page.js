import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Calendar, Clock, AlertCircle, CheckCircle, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { tadaDb } from '@/lib/database/tada-db'
import Link from 'next/link'

/**
 * Calendar dashboard page showing tasks by due dates and scheduling
 * @returns {JSX.Element} Calendar dashboard page
 */
export default async function CalendarPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Validate user session and ID
  if (!session.user?.id) {
    throw new Error('Invalid user session: missing user ID')
  }

  // Fetch tasks with due dates from unified architecture
  const userDb = tadaDb.user(session.user.id)
  const allTasks = userDb.select('tasks', {})
    .filter(task => !task.is_project && task.due_date) // Only tasks with due dates
    .map(task => ({
      ...task,
      tags: JSON.parse(task.tags || '[]'),
      checklist: JSON.parse(task.checklist || '[]'),
      settings: JSON.parse(task.settings || '{}'),
      metadata: JSON.parse(task.metadata || '{}'),
      due_date: new Date(task.due_date)
    }))
    .sort((a, b) => a.due_date - b.due_date) // Sort by due date

  // Categorize tasks by time periods
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)

  const overdueTasks = allTasks.filter(task =>
    task.due_date < today && task.status !== 'completed'
  )
  const todayTasks = allTasks.filter(task =>
    task.due_date >= today && task.due_date < tomorrow
  )
  const tomorrowTasks = allTasks.filter(task =>
    task.due_date >= tomorrow && task.due_date < new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000)
  )
  const upcomingTasks = allTasks.filter(task =>
    task.due_date >= new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000) && task.due_date < nextWeek
  )
  const laterTasks = allTasks.filter(task =>
    task.due_date >= nextWeek
  )

  /**
   * Get priority badge variant based on priority level
   * @param {string} priority - Task priority
   * @returns {string} Badge variant
   */
  /**
   * Get priority badge variant based on priority level
   * @param {string} priority - Task priority (low, medium, high, urgent)
   * @returns {string} Badge variant class name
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
   * Get status icon based on task status
   * @param {string} status - Task status
   * @returns {JSX.Element} Status icon
   */
  /**
   * Get status icon based on task status
   * @param {string} status - Task status (completed, in_progress, pending)
   * @returns {JSX.Element} Status icon component
   */
  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'in_progress':
        return <Clock className="h-4 w-4 text-yellow-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-blue-500" />
    }
  }

  /**
   * Format date for display
   * @param {Date} date - Date to format
   * @returns {string} Formatted date string
   */
  /**
   * Format date for display
   * @param {Date} date - Date to format
   * @returns {string} Formatted date string
   */
  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    })
  }

  /**
   * Render task list section
   * @param {Array} tasks - Tasks to render
   * @param {string} title - Section title
   * @param {string} description - Section description
   * @param {string} variant - Card variant for styling
   * @returns {JSX.Element} Task list section
   */
  /**
   * Render task list section with categorized tasks
   * @param {Object} props - Component props
   * @param {Array} props.tasks - Array of tasks to display
   * @param {string} props.title - Section title
   * @param {string} props.description - Section description
   * @param {string} [props.variant='default'] - Card styling variant
   * @returns {JSX.Element} Task section component
   */
  const TaskSection = ({ tasks, title, description, variant = 'default' }) => (
    <Card className={variant === 'destructive' ? 'border-red-200 bg-red-50/50' : ''}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {title}
          <Badge variant="outline" className="ml-auto">
            {tasks.length}
          </Badge>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {tasks.length > 0 ? (
          tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              role="article"
              aria-label={`Task: ${task.title}`}
            >
              {getStatusIcon(task.status)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-medium text-sm truncate">{task.title}</h3>
                  <Badge variant={getPriorityVariant(task.priority)} className="text-xs">
                    {task.priority}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{formatDate(task.due_date)}</span>
                  {task.description && (
                    <span className="truncate">• {task.description}</span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No tasks {title.toLowerCase()}
          </div>
        )}
      </CardContent>
    </Card>
  )

  return (
    <DashboardLayout
      title="Calendar"
      aria-label="Task calendar with due dates and scheduling"
      data-tool-context="calendar,schedule,due-dates,tasks"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Task Calendar</h1>
          <p className="text-muted-foreground">
            View and manage tasks by due dates and scheduling
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{overdueTasks.length}</div>
              <p className="text-xs text-muted-foreground">Need attention</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{todayTasks.length}</div>
              <p className="text-xs text-muted-foreground">Due today</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tomorrow</CardTitle>
              <Calendar className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{tomorrowTasks.length}</div>
              <p className="text-xs text-muted-foreground">Due tomorrow</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <Calendar className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{upcomingTasks.length}</div>
              <p className="text-xs text-muted-foreground">Due this week</p>
            </CardContent>
          </Card>
        </div>

        {/* Task sections */}
        <div className="space-y-6">
          {overdueTasks.length > 0 && (
            <TaskSection
              tasks={overdueTasks}
              title="Overdue Tasks"
              description="Tasks that are past their due date"
              variant="destructive"
            />
          )}

          <TaskSection
            tasks={todayTasks}
            title="Due Today"
            description="Tasks scheduled for today"
          />

          <TaskSection
            tasks={tomorrowTasks}
            title="Due Tomorrow"
            description="Tasks scheduled for tomorrow"
          />

          <TaskSection
            tasks={upcomingTasks}
            title="This Week"
            description="Tasks due within the next 7 days"
          />

          <TaskSection
            tasks={laterTasks}
            title="Later"
            description="Tasks due after this week"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-6">
          <Link href="/projects">
            <Button className="gap-2">
              <Calendar className="h-4 w-4" />
              Schedule New Task
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline" className="gap-2">
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  )
}