import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { database } from '@/lib/database/db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FolderOpen, List, Plus, CheckSquare } from 'lucide-react'
import Link from 'next/link'

export default async function ProjectListsPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Get all projects for the user
  const projects = database.select(
    'SELECT * FROM projects WHERE owner_user_id = ? OR team_id IN (SELECT team_id FROM team_memberships WHERE user_id = ?) ORDER BY created_at DESC',
    [session.user.id, session.user.id]
  )

  // Get all lists for user's projects
  const lists = database.select(
    `SELECT l.*, p.name as project_name, p.color as project_color,
     COUNT(t.id) as task_count,
     COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_count
     FROM lists l 
     LEFT JOIN projects p ON l.project_id = p.id 
     LEFT JOIN todos t ON l.id = t.list_id
     WHERE l.owner_user_id = ? 
     GROUP BY l.id, p.name, p.color
     ORDER BY p.name, l.position, l.created_at`,
    [session.user.id]
  )

  // Group lists by project
  const listsByProject = lists.reduce((acc, list) => {
    const projectId = list.project_id
    if (!acc[projectId]) {
      acc[projectId] = []
    }
    acc[projectId].push(list)
    return acc
  }, {})

  return (
    <DashboardLayout title="Project Lists">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Project Lists</h1>
            <p className="text-muted-foreground">Manage task lists across all your projects</p>
          </div>
          <Button asChild>
            <Link href="/projects">
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Link>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{projects.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Lists</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lists.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lists.reduce((sum, list) => sum + list.task_count, 0)}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Completed Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lists.reduce((sum, list) => sum + list.completed_count, 0)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Lists by Project */}
        <div className="space-y-6">
          {projects.length > 0 ? (
            projects.map((project) => {
              const projectLists = listsByProject[project.id] || []
              
              return (
                <Card key={project.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ backgroundColor: project.color }}
                        />
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <FolderOpen className="h-5 w-5" />
                            {project.name}
                          </CardTitle>
                          <CardDescription>{project.description}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={project.status === 'active' ? 'default' : 'secondary'}>
                          {project.status}
                        </Badge>
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/projects/${project.id}`}>View Project</Link>
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  
                  {projectLists.length > 0 ? (
                    <CardContent>
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {projectLists.map((list) => (
                          <div key={list.id} className="border rounded-lg p-4 bg-muted/30">
                            <div className="flex items-center gap-2 mb-2">
                              <List className="h-4 w-4" />
                              <h4 className="font-medium">{list.name}</h4>
                            </div>
                            {list.description && (
                              <p className="text-sm text-muted-foreground mb-3">{list.description}</p>
                            )}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <CheckSquare className="h-3 w-3" />
                                {list.completed_count}/{list.task_count} tasks
                              </div>
                              <Badge variant="outline" className="text-xs">
                                Position {list.position + 1}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  ) : (
                    <CardContent>
                      <div className="text-center py-4">
                        <p className="text-muted-foreground">No lists in this project yet</p>
                      </div>
                    </CardContent>
                  )}
                </Card>
              )
            })
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium mb-2">No Projects Yet</h3>
                <p className="text-muted-foreground mb-4">Create your first project to start organizing tasks with lists</p>
                <Button asChild>
                  <Link href="/projects">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Project
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}