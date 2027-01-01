import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { tadaDb } from '@/lib/database/tada-db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Target, AlertTriangle, TrendingUp, Zap, BarChart3, Calendar, Kanban, Timer, List } from 'lucide-react'
import Link from 'next/link'
import { BoardView } from '@/components/project/board-view'
import { WaterfallTimeline } from '@/components/project/waterfall-timeline'
import { GanttChart } from '@/components/project/gantt-chart'
import { ProjectAnalytics } from '@/components/analytics/project-analytics'
import { AdvancedMetrics } from '@/components/analytics/advanced-metrics'

export default async function ProjectDetailPage({ params }) {
  const { id } = await params
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Get project details from unified task architecture
  const userDb = tadaDb.user(session.user.id)
  const project = userDb.selectOne('tasks', {
    where: { id: id, is_project: true }
  })

  if (!project) {
    redirect('/projects')
  }

  // Hydrate JSON fields for project
  project.tags = JSON.parse(project.tags || '[]')
  project.settings = JSON.parse(project.settings || '{}')
  project.metadata = JSON.parse(project.metadata || '{}')

  // Get hierarchical tasks for this project
  const tasks = userDb.select('tasks', {
    where: { parent_id: id },
    orderBy: { status: 'ASC', priority: 'DESC', created_at: 'ASC' }
  }).map(task => ({
    ...task,
    tags: JSON.parse(task.tags || '[]'),
    checklist: JSON.parse(task.checklist || '[]'),
    settings: JSON.parse(task.settings || '{}'),
    metadata: JSON.parse(task.metadata || '{}')
  }))
  
  // Get SWOT analysis (if table exists)
  let swotAnalysis = []
  try {
    swotAnalysis = userDb.select('project_swot', {
      where: { project_id: id },
      orderBy: { category: 'ASC', created_at: 'ASC' }
    }) || []
  } catch (error) {
    // project_swot table might not exist in unified architecture
    console.log('SWOT analysis not available:', error.message)
  }

  // Group SWOT by category
  const swotByCategory = {
    strengths: swotAnalysis.filter(s => s.category === 'strength'),
    weaknesses: swotAnalysis.filter(s => s.category === 'weakness'), 
    opportunities: swotAnalysis.filter(s => s.category === 'opportunity'),
    threats: swotAnalysis.filter(s => s.category === 'threat')
  }

  const swotIcons = {
    strengths: TrendingUp,
    weaknesses: AlertTriangle,
    opportunities: Target,
    threats: Zap
  }

  const swotColors = {
    strengths: 'bg-background/50 border-muted',
    weaknesses: 'bg-background/50 border-muted',
    opportunities: 'bg-background/50 border-muted', 
    threats: 'bg-background/50 border-muted'
  }

  return (
    <DashboardLayout 
      title={project.title}
      aria-label={`Project details for ${project.title}`}
      data-tool-context="project,details,management"
    >
      <div className="space-y-6">
        {/* Header */}
        <div 
          className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4"
          role="banner"
          aria-label="Project header with navigation and details"
          data-tool-context="project,header,navigation"
        >
          <Link href="/projects">
            <Button 
              variant="outline" 
              size="sm"
              aria-label="Navigate back to projects list"
              data-tool-action="navigation.back"
              data-tool-params="target=projects"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Button>
          </Link>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold sm:text-3xl">{project.title}</h1>
            <p className="break-words text-muted-foreground">{project.description}</p>
          </div>
        </div>

        {/* Project Stats */}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant={project.status === 'active' ? 'default' : 'secondary'}>
                {project.status}
              </Badge>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Methodology</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant={project.methodology === 'waterfall' ? 'outline' : 'default'}>
                {project.methodology}
              </Badge>
            </CardContent>
          </Card>
          
          <Card
            role="status"
            aria-label="Hierarchical tasks count"
            data-tool-context="tasks,count"
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Hierarchical Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tasks.filter(t => !t.parent_id).length}</div>
              <p className="text-xs text-muted-foreground">
                {tasks.length} total tasks
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tasks.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">SWOT Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{swotAnalysis.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Project Management Views */}
        <Tabs 
          defaultValue="overview" 
          className="space-y-6"
          role="tablist"
          aria-label="Project management view modes"
          data-tool-context="project,views,tabs"
        >
          <TabsList className="flex w-full justify-start overflow-x-auto md:grid md:grid-cols-5">
            <TabsTrigger value="overview" className="flex flex-none items-center gap-2">
              <List className="h-4 w-4" />
              Overview
            </TabsTrigger>
            {project.methodology === 'board' ? (
              <TabsTrigger value="board" className="flex flex-none items-center gap-2">
                <Kanban className="h-4 w-4" />
                Board
              </TabsTrigger>
            ) : (
              <TabsTrigger value="waterfall" className="flex flex-none items-center gap-2">
                <Timer className="h-4 w-4" />
                Phases
              </TabsTrigger>
            )}
            <TabsTrigger value="gantt" className="flex flex-none items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Gantt
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex flex-none items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex flex-none items-center gap-2">
              <Target className="h-4 w-4" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent 
            value="overview" 
            className="space-y-6"
            role="tabpanel"
            aria-label="Project overview with SWOT analysis and tasks"
            data-tool-context="project,overview,tasks"
          >

            {/* SWOT Analysis */}
            {swotAnalysis.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold">SWOT Analysis</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {Object.entries(swotByCategory).map(([category, items]) => {
                    const Icon = swotIcons[category]
                    const colorClass = swotColors[category]
                    
                    return (
                      <Card key={category} className={colorClass}>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 capitalize">
                            <Icon className="h-5 w-5" />
                            {category} ({items.length})
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {items.map((item) => (
                              <div key={item.id} className="border-b border-border/50 pb-2 last:border-b-0">
                                <h4 className="font-medium">{item.title}</h4>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                                {item.ai_generated && (
                                  <Badge variant="outline" className="mt-1">AI Generated</Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Lists and Tasks */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold">
                Hierarchical Task Structure
              </h2>
              {tasks.length > 0 ? (
                <div className="space-y-4">
                  {tasks.filter(task => !task.parent_id).map((task) => {
                    const childTasks = tasks.filter(t => t.parent_id === task.id)
                    return (
                      <Card key={task.id} className="overflow-hidden">
                        <CardHeader>
                          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="break-words">{task.title}</span>
                              {childTasks.length > 0 && (
                                <Badge variant="outline" className="text-xs">
                                  {childTasks.length} subtasks
                                </Badge>
                              )}
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <Badge variant={
                                task.priority === 'high' ? 'destructive' :
                                task.priority === 'medium' ? 'default' : 'secondary'
                              }>
                                {task.priority}
                              </Badge>
                              <Badge variant={
                                task.status === 'completed' ? 'outline' :
                                task.status === 'in_progress' ? 'default' : 'secondary'
                              }>
                                {task.status}
                              </Badge>
                            </div>
                          </CardTitle>
                          {task.description && (
                            <CardDescription>{task.description}</CardDescription>
                          )}
                        </CardHeader>
                        {childTasks.length > 0 && (
                          <CardContent>
                            <div className="ml-2 space-y-2 border-l-2 border-muted pl-2 sm:ml-4 sm:pl-4">
                              {childTasks.map((childTask) => (
                                <div key={childTask.id} className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="min-w-0 flex-1">
                                    <h4 className="break-words text-sm font-medium">{childTask.title}</h4>
                                    {childTask.description && (
                                      <p className="break-words text-xs text-muted-foreground">{childTask.description}</p>
                                    )}
                                  </div>
                                  <div className="flex flex-none items-center gap-2">
                                    <Badge variant={
                                      childTask.priority === 'high' ? 'destructive' :
                                      childTask.priority === 'medium' ? 'default' : 'secondary'
                                    } className="text-xs">
                                      {childTask.priority}
                                    </Badge>
                                    <Badge variant={
                                      childTask.status === 'completed' ? 'outline' :
                                      childTask.status === 'in_progress' ? 'default' : 'secondary'
                                    } className="text-xs">
                                      {childTask.status}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        )}
                      </Card>
                    )
                  })}
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <p className="text-muted-foreground">No tasks created for this project yet.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="board">
            <BoardView projectId={id} initialTasks={tasks} />
          </TabsContent>

          <TabsContent value="waterfall">
            <WaterfallTimeline projectId={id} initialTasks={tasks} methodology="waterfall" />
          </TabsContent>

          <TabsContent value="gantt">
            <Card>
              <CardContent className="p-3 sm:p-6">
                <GanttChart 
                  projectId={id} 
                  methodology={project.methodology}
                  tasks={tasks}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <ProjectAnalytics projectId={id} />
          </TabsContent>

          <TabsContent value="insights">
            <AdvancedMetrics projectId={id} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
