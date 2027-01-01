"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { 
  Users, 
  Settings, 
  BarChart3, 
  Database, 
  Shield, 
  Activity,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Server,
  Globe,
  UserCog
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

export function AdminDashboard() {
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0
  });
  const [users, setUsers] = useState([]);
  const [systemConfig, setSystemConfig] = useState({});
  const [workflowTemplates, setWorkflowTemplates] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemData();
  }, []);

  const fetchSystemData = async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        fetch('/api/admin/users'),
        fetch('/api/admin/stats')
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }

      // Mock stats for now - you can implement actual API endpoint
      setSystemStats({
        totalUsers: 156,
        activeProjects: 43,
        totalTasks: 892,
        completedTasks: 643
      });

      // Load workflow templates
      setWorkflowTemplates({
        hybrid: {
          name: 'Hybrid (Default)',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          wip_limits: { ready: 10, in_progress: 5, review: 3 },
          enforce_wip_limits: false,
          stage_time_limits: { ready: 7, in_progress: 14, review: 3 }
        },
        kanban: {
          name: 'Pure Kanban',
          task_statuses: ['backlog', 'ready', 'in_progress', 'review', 'done'],
          wip_limits: { ready: 5, in_progress: 3, review: 2 },
          enforce_wip_limits: true
        },
        scrum: {
          name: 'Scrum',
          task_statuses: ['product_backlog', 'sprint_backlog', 'in_progress', 'review', 'done'],
          sprint_length: 14,
          time_boxing: true
        }
      });

    } catch (error) {
      console.error('Error fetching system data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserStatusUpdate = async (userId, newStatus) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        setUsers(users.map(user => 
          user.id === userId ? { ...user, status: newStatus } : user
        ));
      }
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout 
      title="System Administration"
      aria-label="Administrative dashboard with system management tools"
      data-tool-context="admin,dashboard,management"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 
              className="flex items-center gap-2 text-2xl font-bold sm:text-3xl"
              aria-label="Administrative dashboard main section"
            >
              <Shield className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" aria-hidden="true" />
              <span className="truncate">Admin Dashboard</span>
            </h1>
            <p className="text-muted-foreground">System management and configuration</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm"
              aria-label="View system health status"
              aria-describedby="Shows real-time system performance and service availability"
              data-tool-action="admin.viewSystemHealth"
            >
              <Activity className="h-4 w-4 mr-2" aria-hidden="true" />
              System Health
            </Button>
            <Button 
              size="sm"
              aria-label="Access system settings"
              aria-describedby="Configure global system defaults and preferences"
              data-tool-action="admin.openSettings"
            >
              <Settings className="h-4 w-4 mr-2" aria-hidden="true" />
              Settings
            </Button>
          </div>
        </div>

        {/* System Overview Stats */}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">+12 this month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Active Projects
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStats.activeProjects}</div>
              <p className="text-xs text-muted-foreground">87% completion rate</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Total Tasks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStats.totalTasks}</div>
              <p className="text-xs text-muted-foreground">{systemStats.completedTasks} completed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                System Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">98.5%</div>
              <p className="text-xs text-muted-foreground">All systems operational</p>
            </CardContent>
          </Card>
        </div>

        {/* Admin Tabs */}
        <Tabs 
          defaultValue="users" 
          className="space-y-6"
          aria-label="Admin dashboard sections"
          data-tool-context="admin,navigation"
        >
          <TabsList className="flex w-full justify-start overflow-x-auto md:grid md:grid-cols-5">
            <TabsTrigger 
              value="users" 
              className="flex flex-none items-center gap-2"
              aria-label="User management section"
              data-tool-action="admin.showUsers"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Users
            </TabsTrigger>
            <TabsTrigger value="workflows" className="flex flex-none items-center gap-2">
              <Activity className="h-4 w-4" />
              Workflows
            </TabsTrigger>
            <TabsTrigger value="config" className="flex flex-none items-center gap-2">
              <Settings className="h-4 w-4" />
              Configuration
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex flex-none items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="system" className="flex flex-none items-center gap-2">
              <Server className="h-4 w-4" />
              System
            </TabsTrigger>
          </TabsList>

          {/* Users Management */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage user accounts, roles, and permissions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.length > 0 ? (
                    <>
                      {/* Mobile / tablet cards */}
                      <div className="space-y-3 md:hidden">
                        {users.map((user) => (
                          <div key={user.id} className="rounded-lg border p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500 text-sm font-medium text-white">
                                {user.name?.charAt(0) || user.email?.charAt(0)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-medium">{user.name || 'Unknown'}</div>
                                <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                              </div>
                              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="shrink-0">
                                {user.role || 'user'}
                              </Badge>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <Badge variant={user.status === 'active' ? 'default' : 'secondary'}>
                                  {user.status || 'active'}
                                </Badge>
                                <span>
                                  Last active: {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                                </span>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUserStatusUpdate(
                                  user.id,
                                  user.status === 'active' ? 'suspended' : 'active'
                                )}
                              >
                                {user.status === 'active' ? 'Suspend' : 'Activate'}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop table */}
                      <div className="hidden overflow-x-auto rounded-lg border md:block">
                        <div className="min-w-[720px]">
                          <div className="grid grid-cols-5 gap-4 border-b bg-muted/50 p-4 font-medium">
                            <div>User</div>
                            <div>Role</div>
                            <div>Status</div>
                            <div>Last Active</div>
                            <div>Actions</div>
                          </div>
                          {users.map((user) => (
                            <div key={user.id} className="grid grid-cols-5 gap-4 border-b p-4 last:border-b-0">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500 text-sm font-medium text-white">
                                  {user.name?.charAt(0) || user.email?.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate font-medium">{user.name || 'Unknown'}</div>
                                  <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                                </div>
                              </div>
                              <div>
                                <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                  {user.role || 'user'}
                                </Badge>
                              </div>
                              <div>
                                <Badge variant={user.status === 'active' ? 'default' : 'secondary'}>
                                  {user.status || 'active'}
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUserStatusUpdate(
                                    user.id,
                                    user.status === 'active' ? 'suspended' : 'active'
                                  )}
                                >
                                  {user.status === 'active' ? 'Suspend' : 'Activate'}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8">
                      <UserCog className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No users found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workflow Templates */}
          <TabsContent value="workflows">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Workflow Templates</CardTitle>
                  <CardDescription>Configure default workflow templates for different project methodologies</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(workflowTemplates).map(([key, template]) => (
                      <Card key={key} className="border-2">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg">{template.name}</CardTitle>
                          <div className="flex flex-wrap gap-1">
                            {template.task_statuses?.map((status) => (
                              <Badge key={status} variant="outline" className="text-xs">
                                {status.replace('_', ' ')}
                              </Badge>
                            ))}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {template.wip_limits && (
                            <div>
                              <Label className="text-sm font-medium">WIP Limits</Label>
                              <div className="text-sm text-muted-foreground">
                                {Object.entries(template.wip_limits).map(([stage, limit]) => (
                                  <div key={stage}>{stage}: {limit}</div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {template.stage_time_limits && (
                            <div>
                              <Label className="text-sm font-medium">Time Limits</Label>
                              <div className="text-sm text-muted-foreground">
                                {Object.entries(template.stage_time_limits).map(([stage, days]) => (
                                  <div key={stage}>{stage}: {days} days</div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          <div className="flex gap-2 pt-2">
                            <Button variant="outline" size="sm" className="flex-1">
                              Edit
                            </Button>
                            <Button variant="outline" size="sm">
                              Clone
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* System Configuration */}
          <TabsContent value="config">
            <Card>
              <CardHeader>
                <CardTitle>System Configuration</CardTitle>
                <CardDescription>Configure global system settings and defaults</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Default Project Methodology</Label>
                      <Select defaultValue="hybrid">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hybrid">Hybrid (Flexible)</SelectItem>
                          <SelectItem value="kanban">Pure Kanban</SelectItem>
                          <SelectItem value="scrum">Scrum</SelectItem>
                          <SelectItem value="waterfall">Waterfall</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Default Task Priority</Label>
                      <Select defaultValue="medium">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Switch id="auto-notifications" defaultChecked />
                      <Label htmlFor="auto-notifications">Enable automatic notifications</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch id="wip-warnings" defaultChecked />
                      <Label htmlFor="wip-warnings">Show WIP limit warnings</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch id="time-tracking" defaultChecked />
                      <Label htmlFor="time-tracking">Enable time tracking by default</Label>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button>Save Changes</Button>
                    <Button variant="outline">Reset to Defaults</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics */}
          <TabsContent value="analytics">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>System Analytics</CardTitle>
                  <CardDescription>Overview of system usage and performance metrics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">Analytics dashboard coming soon</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Will include user engagement, project completion rates, and workflow efficiency metrics
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* System Status */}
          <TabsContent value="system">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>System Status</CardTitle>
                  <CardDescription>Monitor system health and performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        <div>
                          <div className="font-medium">Database</div>
                          <div className="text-sm text-muted-foreground">Multi-database architecture operational</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700">
                        Healthy
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        <div>
                          <div className="font-medium">API Services</div>
                          <div className="text-sm text-muted-foreground">80 endpoints operational</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700">
                        Healthy
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        <div>
                          <div className="font-medium">File Storage</div>
                          <div className="text-sm text-muted-foreground">Upload system operational</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700">
                        Healthy
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                        <div>
                          <div className="font-medium">WebSocket Connection</div>
                          <div className="text-sm text-muted-foreground">Real-time features in development</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                        Pending
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}