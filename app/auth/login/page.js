'use client'

import { LoginForm } from '@/components/login-form'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { Card } from '@/components/ui/card'

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Theme switcher in top right */}
      <div className="fixed top-4 right-4 z-10">
        <ThemeSwitcher />
      </div>

      <div className="container mx-auto flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-foreground mb-2">tada</h1>
            <p className="text-muted-foreground">Todo App with Style</p>
          </div>
          
          <LoginForm />
        </div>
      </div>
    </div>
  )
}