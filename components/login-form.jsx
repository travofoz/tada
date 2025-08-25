'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react' // Keep import to prevent crashes
import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

export function LoginForm({
  className,
  isRegister = false,
  ...props
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      if (isRegister) {
        // Handle registration
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        })

        const data = await res.json()

        if (!res.ok) {
          setError(data.error || 'Registration failed')
          setIsLoading(false)
          return
        }

        // Registration successful, redirect to pending
        window.location.href = '/auth/pending'
      } else {
        // Handle login
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false,
          callbackUrl
        })

        if (result?.error) {
          setError('Invalid email or password')
          setIsLoading(false)
        } else if (result?.ok) {
          // Show welcome toast
          toast.info("Mind the mess. This is brainstorming mode so things are just thrown wherever for now and in various states of brokenness", {
            duration: 6000,
            style: {
              maxWidth: '500px'
            }
          })
          
          // Force full page reload to ensure session is properly hydrated
          // and middleware re-evaluates auth state (prevents Next.js cache issues)
          setTimeout(() => {
            window.location.href = callbackUrl
          }, 1000)
        }
      }
    } catch (err) {
      console.error(isRegister ? 'Registration error:' : 'Login error:', err)
      setError(`An error occurred during ${isRegister ? 'registration' : 'login'}`)
      setIsLoading(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form 
            className="p-6 md:p-8" 
            onSubmit={handleSubmit}
            role="form"
            aria-label={isRegister ? "User registration form" : "User login form"}
            data-tool-action={isRegister ? "auth.register" : "auth.login"}
            data-tool-params="email,password"
          >
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center text-center">
                <h1 className="text-2xl font-bold">{isRegister ? 'Create Account' : 'Welcome back'}</h1>
                <p className="text-muted-foreground text-balance">
                  {isRegister ? 'Create your tada account' : 'Sign into tada'}
                </p>
              </div>
              
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {error}
                  </AlertDescription>
                </Alert>
              )}
              
              <div className="grid gap-3">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  required
                  aria-label="Email address for authentication"
                  aria-describedby="Enter your email address to sign in"
                  data-tool-action="auth.inputEmail"
                  data-tool-params="email"
                />
              </div>
              
              <div className="grid gap-3">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  <a
                    href="#"
                    className="ml-auto text-sm underline-offset-2 hover:underline"
                  >
                    Forgot your password?
                  </a>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                  aria-label="Password for authentication"
                  aria-describedby="Enter your password to sign in"
                  data-tool-action="auth.inputPassword"
                  data-tool-params="password"
                />
              </div>
              
              <Button 
                type="submit" 
                className="w-full" 
                disabled={isLoading}
                aria-label={isRegister ? "Create new account" : "Sign into account"}
                aria-describedby={isRegister ? "Creates user account and redirects to dashboard" : "Authenticates user and redirects to dashboard"}
                data-tool-action={isRegister ? "auth.submitRegistration" : "auth.submitLogin"}
                data-tool-params="email,password"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isRegister ? 'Creating account...' : 'Signing in...'}
                  </>
                ) : (
                  isRegister ? 'Create Account' : 'Login'
                )}
              </Button>
              
              
              <div className="text-center text-sm">
                Don&apos;t have an account?{" "}
                <a href="/auth/register" className="underline underline-offset-4">
                  Sign up
                </a>
              </div>
            </div>
          </form>
          
          <div className="relative hidden md:block overflow-hidden">
            <video
              autoPlay
              loop
              muted
              playsInline
              poster="/videos/login-poster.jpg"
              className="absolute inset-0 h-full w-full object-cover"
            >
              <source src="/videos/login-square.webm" type="video/webm" />
              <source src="/videos/login-square.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            <div className="absolute inset-0 bg-black/20" />
          </div>
        </CardContent>
      </Card>
      
      <div className="text-muted-foreground text-center text-xs text-balance">
        By clicking continue, you agree to our{" "}
        <a href="/legal/terms" className="underline underline-offset-4 hover:text-primary">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="/legal/privacy" className="underline underline-offset-4 hover:text-primary">
          Privacy Policy
        </a>.
      </div>
    </div>
  )
}