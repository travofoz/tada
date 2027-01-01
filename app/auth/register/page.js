import { Suspense } from 'react'
import { RegisterForm } from '@/components/register-form'
import { ThemeSwitcher } from '@/components/theme-switcher'

function LoadingForm() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <div 
      className="bg-muted flex min-h-svh flex-col items-center justify-center p-4 pt-16 md:p-10"
      role="main"
      aria-label="User registration page"
      data-tool-context="auth,register"
    >
      {/* Theme switcher in top-right corner */}
      <div className="absolute top-4 right-4 z-10">
        <ThemeSwitcher />
      </div>
      
      <div 
        className="w-full max-w-2xl"
        role="region"
        aria-label="Registration form container"
        data-tool-context="auth,form"
      >
        <Suspense fallback={<LoadingForm />}>
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  )
}