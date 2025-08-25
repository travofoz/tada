'use client'

import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')

  // Map error codes to user-friendly messages (no sensitive info)
  const getErrorMessage = (errorCode) => {
    switch (errorCode) {
      case 'CredentialsSignin':
        return 'Invalid credentials. Please check your email and password.'
      case 'OAuthSignin':
      case 'OAuthCallback':
      case 'OAuthCreateAccount':
        return 'Authentication service temporarily unavailable.'
      case 'EmailCreateAccount':
        return 'Unable to create account with this email.'
      case 'Callback':
        return 'Authentication callback failed.'
      case 'OAuthAccountNotLinked':
        return 'Account linking failed.'
      case 'EmailSignin':
        return 'Email authentication failed.'
      case 'SessionRequired':
        return 'Please sign in to continue.'
      default:
        return 'Authentication failed. Please try again.'
    }
  }

  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20 p-4"
      role="main"
      aria-label="Authentication error page"
      data-tool-context="auth,error"
    >
      <Card 
        className="w-full max-w-md"
        role="alert"
        aria-label="Authentication error details"
        data-tool-context="auth,error,alert"
      >
        <CardHeader className="text-center">
          <div 
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10"
            role="img"
            aria-label="Error icon"
          >
            <AlertCircle className="h-6 w-6 text-destructive" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">Authentication Error</CardTitle>
          <CardDescription>
            {getErrorMessage(error)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Link href="/auth/login">
              <Button 
                className="w-full"
                aria-label="Return to login page"
                aria-describedby="Navigate back to authentication form"
                data-tool-action="auth.backToLogin"
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Back to Login
              </Button>
            </Link>
            <Link href="/">
              <Button 
                variant="outline" 
                className="w-full"
                aria-label="Return to homepage"
                aria-describedby="Navigate to application home page"
                data-tool-action="navigation.goHome"
              >
                Go Home
              </Button>
            </Link>
          </div>
          
          {process.env.NODE_ENV === 'development' && error && (
            <div className="mt-4 p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">
                Debug: {error}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}