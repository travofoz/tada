'use client'

import { RegisterForm } from '@/components/register-form'
import { ThemeSwitcher } from '@/components/theme-switcher'

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Theme switcher in top right */}
      <div className="fixed top-4 right-4 z-10">
        <ThemeSwitcher />
      </div>

      <div className="container mx-auto flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <RegisterForm />
        </div>
      </div>
    </div>
  )
}