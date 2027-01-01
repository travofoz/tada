import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Settings, Palette, Bell, Shield, Database, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ThemeSwitcher } from '@/components/theme-switcher'
import Link from 'next/link'

/**
 * Settings dashboard page for user preferences and app configuration
 * @returns {JSX.Element} Settings dashboard page
 */
export default async function SettingsPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Validate user session and ID
  if (!session.user?.id) {
    throw new Error('Invalid user session: missing user ID')
  }

  return (
    <DashboardLayout
      title="Settings"
      aria-label="Application settings and user preferences"
      data-tool-context="settings,preferences,configuration"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
          <p className="text-muted-foreground">
            Manage your preferences and application configuration
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Appearance Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Appearance
              </CardTitle>
              <CardDescription>
                Customize the look and feel of your workspace
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="theme-switcher" className="text-sm font-medium">
                    Theme
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Choose your preferred theme and color scheme
                  </p>
                </div>
                <ThemeSwitcher />
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="compact-mode" className="text-sm font-medium">
                    Compact Mode
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Use a more compact layout for the interface
                  </p>
                </div>
                <Switch id="compact-mode" />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="animations" className="text-sm font-medium">
                    Animations
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Enable or disable interface animations
                  </p>
                </div>
                <Switch id="animations" defaultChecked />
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>
                Control when and how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="desktop-notifications" className="text-sm font-medium">
                    Desktop Notifications
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Receive browser notifications for important updates
                  </p>
                </div>
                <Switch id="desktop-notifications" defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="due-date-reminders" className="text-sm font-medium">
                    Due Date Reminders
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Get notified when tasks are approaching their due date
                  </p>
                </div>
                <Switch id="due-date-reminders" defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="team-updates" className="text-sm font-medium">
                    Team Updates
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Notifications about team activity and mentions
                  </p>
                </div>
                <Switch id="team-updates" />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="notification-frequency" className="text-sm font-medium">
                  Notification Frequency
                </Label>
                <Select defaultValue="instant">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instant">Instant</SelectItem>
                    <SelectItem value="hourly">Hourly digest</SelectItem>
                    <SelectItem value="daily">Daily digest</SelectItem>
                    <SelectItem value="weekly">Weekly digest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Privacy & Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Privacy & Security
              </CardTitle>
              <CardDescription>
                Manage your account security and data privacy
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="two-factor" className="text-sm font-medium">
                    Two-Factor Authentication
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  Configure
                </Button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="activity-logging" className="text-sm font-medium">
                    Activity Logging
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Keep a log of your account activity
                  </p>
                </div>
                <Switch id="activity-logging" defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="data-sharing" className="text-sm font-medium">
                    Analytics & Insights
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Help improve the app by sharing usage analytics
                  </p>
                </div>
                <Switch id="data-sharing" />
              </div>

              <Separator />

              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  <Shield className="h-4 w-4 mr-2" />
                  View Security Log
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Database className="h-4 w-4 mr-2" />
                  Download My Data
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Productivity Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Productivity
              </CardTitle>
              <CardDescription>
                Configure productivity features and workflows
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="default-view" className="text-sm font-medium">
                  Default Project View
                </Label>
                <Select defaultValue="board">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="board">Board View</SelectItem>
                    <SelectItem value="list">List View</SelectItem>
                    <SelectItem value="gantt">Gantt Chart</SelectItem>
                    <SelectItem value="calendar">Calendar View</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-auto-assign" className="text-sm font-medium">
                  Auto-assign Priority
                </Label>
                <Select defaultValue="medium">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="ask">Always ask</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="auto-archive" className="text-sm font-medium">
                    Auto-archive Completed
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically archive tasks after 30 days
                  </p>
                </div>
                <Switch id="auto-archive" defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="time-tracking" className="text-sm font-medium">
                    Automatic Time Tracking
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Track time spent on tasks automatically
                  </p>
                </div>
                <Switch id="time-tracking" />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="ai-suggestions" className="text-sm font-medium">
                    AI Task Suggestions
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Get AI-powered task and project suggestions
                  </p>
                </div>
                <Switch id="ai-suggestions" defaultChecked />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-6">
          <Button className="gap-2">
            <Settings className="h-4 w-4" />
            Save Settings
          </Button>
          <Button variant="outline" className="gap-2">
            Reset to Defaults
          </Button>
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