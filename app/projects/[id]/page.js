import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { database, swotDb } from '@/lib/database/db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Target, AlertTriangle, TrendingUp, Zap, BarChart3, Calendar, Kanban, Timer, List } from 'lucide-react'
import Link from 'next/link'
import { KanbanBoard } from '@/components/project/kanban-board'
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

  // Get project details
  const project = database.selectOne(
    'SELECT * FROM projects WHERE id = ? AND (owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?))',
    [id, session.user.id, session.user.id]
  )

  if (!project) {
    redirect('/projects')
  }

  // Get project SWOT analysis
  const swotAnalysis = swotDb.getForProject(id)

  // Get project lists and tasks
  const lists = database.select(
    project.methodology === 'waterfall' 
      ? 'SELECT * FROM lists WHERE project_id = ? ORDER BY phase_order, position, created_at'
      : 'SELECT * FROM lists WHERE project_id = ? ORDER BY position, created_at',
    [id]
  )

  const tasks = database.select(
    'SELECT * FROM todos WHERE project_id = ? ORDER BY status, priority DESC, created_at',
    [id]
  )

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
    <DashboardLayout title={project.name}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/projects">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground">{project.description}</p>
          </div>
        </div>

        {/* Project Stats */}
        <div className="grid gap-4 md:grid-cols-5">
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
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Lists</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lists.length}</div>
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
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <List className="h-4 w-4" />
              Overview
            </TabsTrigger>
            {project.methodology === 'kanban' ? (
              <TabsTrigger value="kanban" className="flex items-center gap-2">
                <Kanban className="h-4 w-4" />
                Kanban
              </TabsTrigger>
            ) : (
              <TabsTrigger value="waterfall" className="flex items-center gap-2">
                <Timer className="h-4 w-4" />
                Phases
              </TabsTrigger>
            )}
            <TabsTrigger value="gantt" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Gantt
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">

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
                {project.methodology === 'waterfall' ? 'Project Phases' : 'Lists & Tasks'}
              </h2>
              {lists.length > 0 ? (
                <div className="space-y-4">
                  {lists.map((list, index) => (
                    <Card key={list.id}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          {project.methodology === 'waterfall' && (
                            <Badge variant="outline" className="text-xs">
                              Phase {list.phase_order + 1}
                            </Badge>
                          )}
                          {list.name}
                        </CardTitle>
                        <CardDescription>{list.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {(() => {
                          const listTasks = tasks.filter(task => task.list_id === list.id)
                          return listTasks.length > 0 ? (
                            <div className="space-y-2">
                              {listTasks.map((task) => (
                                <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                                  <div className="flex-1">
                                    <h4 className="font-medium">{task.title}</h4>
                                    {task.description && (
                                      <p className="text-sm text-muted-foreground">{task.description}</p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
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
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-sm text-muted-foreground">
                              No tasks in this list yet
                            </div>
                          )
                        })()}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <p className="text-muted-foreground">No lists created for this project yet.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {project.methodology === 'kanban' ? (
            <TabsContent value="kanban">
              <KanbanBoard projectId={id} initialTasks={tasks} />
            </TabsContent>
          ) : (
            <TabsContent value="waterfall">
              <WaterfallTimeline projectId={id} initialTasks={tasks} methodology="waterfall" />
            </TabsContent>
          )}

          <TabsContent value="gantt">
            <Card>
              <CardContent className="p-6">
                <GanttChart 
                  projectId={id} 
                  methodology={project.methodology}
                  tasks={tasks}
                  lists={lists}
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