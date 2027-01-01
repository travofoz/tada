import { Suspense } from 'react'
import { LoginForm } from '@/components/login-form'
import { ThemeSwitcher } from '@/components/theme-switcher'

function LoadingForm() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div 
      className="bg-muted flex min-h-svh flex-col items-center justify-center p-4 pt-16 md:p-10"
      role="main"
      aria-label="User authentication page"
      data-tool-context="auth,login"
    >
      {/* Theme switcher in top-right corner */}
      <div className="absolute top-4 right-4 z-10">
        <ThemeSwitcher />
      </div>
      
      <div 
        className="w-full max-w-sm md:max-w-3xl"
        role="region"
        aria-label="Login form container"
        data-tool-context="auth,form"
      >
        <Suspense fallback={<LoadingForm />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}