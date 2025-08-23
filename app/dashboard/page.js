import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { signOut } from 'next-auth/react'

/**
 * Basic Dashboard Page - placeholder until full dashboard is built
 */
export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold">tada</h1>
            <div className="hidden md:flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">Welcome,</span>
              <span className="text-sm font-medium">{session.user?.name}</span>
              {session.user?.role === 'admin' && (
                <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">
                  Admin
                </span>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <ThemeSwitcher />
            <form action="/api/auth/signout" method="post">
              <Button variant="outline" size="sm" type="submit">
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-4 space-y-6">
        {/* Welcome Card */}
        <Card>
          <CardHeader>
            <CardTitle>Welcome to Tada! 🎉</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              You're successfully logged in! This is a basic dashboard placeholder.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">User Info</h3>
                <div className="text-sm space-y-1">
                  <p><strong>Name:</strong> {session.user?.name}</p>
                  <p><strong>Email:</strong> {session.user?.email}</p>
                  <p><strong>Role:</strong> {session.user?.role}</p>
                  <p><strong>ID:</strong> {session.user?.id}</p>
                </div>
              </div>
              
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">Theme System</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Try switching themes using the theme picker in the top right!
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>✨ 35+ Beautiful Themes</p>
                  <p>🎨 OKCHL Color System</p>
                  <p>🌙 Light/Dark/System modes</p>
                </div>
              </div>
            </div>

            {/* Features Coming Soon */}
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-2">Coming Soon</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                <div className="flex items-center space-x-2">
                  <span>📝</span>
                  <span>Todo Management</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>📁</span>
                  <span>Projects</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>🏷️</span>
                  <span>Categories</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>🔗</span>
                  <span>Dependencies</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>💾</span>
                  <span>Rich Content</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>👥</span>
                  <span>User Management</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}