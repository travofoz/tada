import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Link from 'next/link'

/**
 * Home page - redirect authenticated users to dashboard,
 * show landing page to unauthenticated users
 */
export default async function Home() {
  const session = await getServerSession(authOptions)

  // If user is authenticated, redirect to dashboard
  if (session) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Theme switcher in top right */}
      <div className="fixed top-4 right-4 z-10">
        <ThemeSwitcher />
      </div>

      <div className="container mx-auto flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md text-center space-y-8">
          {/* Brand Header */}
          <div>
            <h1 className="text-6xl font-bold text-foreground mb-4">tada</h1>
            <p className="text-xl text-muted-foreground mb-2">Todo App with Style</p>
            <p className="text-sm text-muted-foreground">
              Beautiful themes, powerful features, mobile-first design
            </p>
          </div>

          {/* Action Cards */}
          <div className="space-y-4">
            <Card className="p-6">
              <CardContent className="p-0 space-y-4">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold">Get Started</h2>
                  <p className="text-sm text-muted-foreground">
                    Sign in to your account or create a new one to start organizing your tasks
                  </p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button asChild className="flex-1">
                    <Link href="/auth/login">Sign In</Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/auth/register">Create Account</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Test Accounts Info */}
            <Card className="bg-muted/20">
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground space-y-1">
                  <p className="font-medium">Test Accounts Available:</p>
                  <p>Admin: admin@tada.monster / admin999</p>
                  <p>User: user@tada.monster / user999</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Features Preview */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>✨ 35+ Beautiful Themes</p>
            <p>🔐 Secure Authentication</p>
            <p>📱 Mobile-First Design</p>
            <p>🎨 OKCHL Color System</p>
          </div>
        </div>
      </div>
    </div>
  )
}