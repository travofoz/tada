'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Loader2, AlertCircle, RefreshCw, Eye, EyeOff, HelpCircle, Zap, Copy } from 'lucide-react'
import { PasswordStrengthIndicator } from '@/components/password-strength-indicator'
import { PasswordMatchIndicator } from '@/components/password-match-indicator'
import { toast } from 'sonner'

export function RegisterForm({
  className,
  ...props
}) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [passwordSuggestions, setPasswordSuggestions] = useState([])
  const [traditionalPasswords, setTraditionalPasswords] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showPassphrases, setShowPassphrases] = useState(false)
  const [showTraditional, setShowTraditional] = useState(false)
  const router = useRouter()

  // Check for pending project data on mount
  useEffect(() => {
    const pendingProject = localStorage.getItem('pendingProject')
    if (pendingProject) {
      console.log('Found pending project data:', JSON.parse(pendingProject))
      // We'll create this project after successful registration
    }
  }, [])

  // Copy password to clipboard with toast
  const copyToClipboard = async (password) => {
    let copySuccessful = false
    
    console.log('Clipboard debug:', {
      hasNavigator: typeof navigator !== 'undefined',
      hasClipboard: typeof navigator !== 'undefined' && !!navigator.clipboard,
      isSecureContext: window.isSecureContext,
      protocol: window.location.protocol,
      hostname: window.location.hostname
    })
    
    try {
      // Try modern clipboard API first (only if available and in secure context)
      if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(password)
        copySuccessful = true
        console.log('✅ Modern clipboard API worked')
      } else {
        // Fallback for non-secure contexts (like remote development)
        const textArea = document.createElement('textarea')
        textArea.value = password
        textArea.style.position = 'fixed'
        textArea.style.left = '-999999px'
        textArea.style.top = '-999999px'
        textArea.style.opacity = '0'
        textArea.style.pointerEvents = 'none'
        document.body.appendChild(textArea)
        
        // Focus and select text
        textArea.focus()
        textArea.select()
        textArea.setSelectionRange(0, password.length)
        
        // Try to copy
        copySuccessful = document.execCommand('copy')
        document.body.removeChild(textArea)
      }
      
      if (copySuccessful) {
        toast.success('Password copied to clipboard!')
      } else {
        // Show password in toast for manual copy since clipboard methods failed
        toast('Clipboard access denied. Password:', {
          description: password,
          duration: 8000,
          action: {
            label: 'Select All',
            onClick: () => {
              // Create another textarea and select all for easy manual copy
              const tempArea = document.createElement('textarea')
              tempArea.value = password
              tempArea.style.position = 'fixed'
              tempArea.style.left = '50%'
              tempArea.style.top = '50%'
              tempArea.style.transform = 'translate(-50%, -50%)'
              tempArea.style.zIndex = '9999'
              tempArea.style.background = 'white'
              tempArea.style.border = '2px solid #333'
              tempArea.style.padding = '10px'
              document.body.appendChild(tempArea)
              tempArea.focus()
              tempArea.select()
              
              // Remove after 3 seconds
              setTimeout(() => {
                if (document.body.contains(tempArea)) {
                  document.body.removeChild(tempArea)
                }
              }, 3000)
            }
          }
        })
      }
    } catch (err) {
      console.error('Failed to copy:', err)
      // Show password in toast for manual copy
      toast('Clipboard failed. Manual copy:', {
        description: password,
        duration: 8000
      })
    }
  }

  // Generate password suggestions (passphrases) with toggle
  const generatePasswordSuggestions = async () => {
    if (showPassphrases && passwordSuggestions.length > 0) {
      // Toggle off if already showing
      setShowPassphrases(false)
      setPasswordSuggestions([])
      return
    }
    
    // Close traditional if open
    setShowTraditional(false)
    setTraditionalPasswords([])
    
    try {
      const response = await fetch('/api/auth/register?action=password-suggestions&count=3')
      const data = await response.json()
      setPasswordSuggestions(data.suggestions || [])
      setShowPassphrases(true)
    } catch (error) {
      console.error('Failed to generate password suggestions:', error)
      toast.error('Failed to generate passphrases')
    }
  }

  // Generate a strong traditional password
  const generateTraditionalPassword = () => {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const lowercase = 'abcdefghijklmnopqrstuvwxyz'  
    const numbers = '0123456789'
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?'
    
    // Ensure we have at least one of each required type
    let password = ''
    password += uppercase[Math.floor(Math.random() * uppercase.length)]
    password += lowercase[Math.floor(Math.random() * lowercase.length)]
    password += numbers[Math.floor(Math.random() * numbers.length)]
    password += symbols[Math.floor(Math.random() * symbols.length)]
    
    // Fill remaining 12 characters randomly
    const allChars = uppercase + lowercase + numbers + symbols
    for (let i = 4; i < 16; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)]
    }
    
    // Shuffle the password
    return password.split('').sort(() => 0.5 - Math.random()).join('')
  }

  // Generate 3 traditional password options with toggle
  const generateTraditionalPasswords = () => {
    if (showTraditional && traditionalPasswords.length > 0) {
      // Toggle off if already showing
      setShowTraditional(false)
      setTraditionalPasswords([])
      return
    }
    
    // Close passphrases if open
    setShowPassphrases(false)
    setPasswordSuggestions([])
    
    const passwords = []
    for (let i = 0; i < 3; i++) {
      passwords.push(generateTraditionalPassword())
    }
    setTraditionalPasswords(passwords)
    setShowTraditional(true)
  }

  const usePassword = (password) => {
    setFormData(prev => ({
      ...prev,
      password: password,
      confirmPassword: password
    }))
    setShowPasswordModal(false)
    copyToClipboard(password)
  }

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    // Validation
    const requiredFields = ['name', 'email', 'password', 'confirmPassword']
    const missingFields = requiredFields.filter(field => !formData[field].trim())
    
    if (missingFields.length > 0) {
      setError(`Missing required fields: ${missingFields.join(', ')}`)
      setIsLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters')
      setIsLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Registration failed')
        setIsLoading(false)
        return
      }

      // Registration successful - now auto-login and create project
      const signInResult = await signIn('credentials', {
        email: formData.email,
        password: formData.password,
        redirect: false
      })
      
      if (!signInResult?.ok) {
        // If auto-login fails, redirect to login
        router.push('/auth/login?message=Account created successfully')
        return
      }

      // Now logged in - check for pending project
      const pendingProject = localStorage.getItem('pendingProject')
      if (pendingProject) {
        try {
          const projectData = JSON.parse(pendingProject)
          
          // Create the project now that we're logged in
          const projectRes = await fetch('/api/projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              name: projectData.name,
              description: projectData.description,
              estimation: projectData.estimation
            })
          })
          
          if (projectRes.ok) {
            const projectData = await projectRes.json()
            // Clear pending project and redirect to specific project
            localStorage.removeItem('pendingProject')
            toast.success('Account created and project added!')
            router.push(`/projects/${projectData.project.id}`)
          } else {
            // If project creation fails, still redirect to dashboard
            toast.success('Account created successfully!')
            router.push('/dashboard')
          }
        } catch (err) {
          console.error('Error creating pending project:', err)
          toast.success('Account created successfully!')
          router.push('/dashboard')
        }
      } else {
        // Normal registration flow - redirect to dashboard
        toast.success('Account created successfully!')
        router.push('/dashboard')
      }
    } catch (err) {
      console.error('Registration error:', err)
      setError('An error occurred during registration')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {/* Brand Header */}
      <div className="text-center mb-6">
        <h1 className="mb-2 text-3xl font-bold text-foreground sm:text-4xl">
          tada
        </h1>
        <p className="text-lg text-muted-foreground">
          AI-Powered Project Management Suite
        </p>
      </div>

      <Card className="w-full mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
          <p className="text-muted-foreground">
            Join thousands of teams using complete project management
          </p>
        </CardHeader>
        
        <CardContent>
          <form 
            onSubmit={handleSubmit} 
            className="space-y-6"
            role="form"
            aria-label="User registration form"
            data-tool-action="auth.register"
            data-tool-params="name,email,password"
          >
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {/* Personal Information */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="John Smith"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={isLoading}
                    required
                    aria-label="Full name for account"
                    aria-describedby="Enter your full name for the account"
                    data-tool-action="auth.inputName"
                    data-tool-params="name"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="your.email@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isLoading}
                    required
                    aria-label="Email address for account"
                    aria-describedby="Enter your email address for the account"
                    data-tool-action="auth.inputEmail"
                    data-tool-params="email"
                  />
                </div>
              </div>
            </div>

            {/* Password Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground border-b pb-2">Password</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <div className="h-6 flex items-center justify-between">
                    <Label htmlFor="password">Password *</Label>
                    <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
                      <DialogTrigger asChild>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          className="h-auto p-1 text-xs"
                        >
                          <HelpCircle className="h-3 w-3 mr-1" />
                          Generate
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px]">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            <Zap className="h-5 w-5 text-yellow-500" />
                            Password Generator
                          </DialogTitle>
                          <DialogDescription>
                            Choose a secure password style
                          </DialogDescription>
                        </DialogHeader>
                        
                        <div className="space-y-6">
                          {/* Passphrase Option */}
                          <div className="space-y-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                                <span className="text-green-600 dark:text-green-400 font-bold text-sm">1</span>
                              </div>
                              <div>
                                <h4 className="font-semibold text-green-600 dark:text-green-400">Passphrases (Recommended)</h4>
                                <p className="text-sm text-muted-foreground">Strong and easy to remember</p>
                              </div>
                            </div>
                            <div className="ml-10 space-y-2">
                              <Button 
                                type="button" 
                                onClick={generatePasswordSuggestions}
                                className="w-full"
                                variant={showPassphrases ? "default" : "outline"}
                              >
                                <RefreshCw className="h-4 w-4 mr-2" />
                                {showPassphrases ? 'Hide Passphrases' : 'Generate Passphrase Options'}
                              </Button>
                              
                              {showPassphrases && passwordSuggestions.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Choose one:</p>
                                  {passwordSuggestions.map((suggestion, index) => (
                                    <div key={index} className="flex gap-2">
                                      <button
                                        type="button"
                                        className="flex-1 text-left text-sm px-3 py-2 rounded bg-green-50 dark:bg-green-900/40 hover:bg-green-100 dark:hover:bg-green-900/60 border font-mono transition-colors"
                                        onClick={() => usePassword(suggestion)}
                                      >
                                        {suggestion}
                                      </button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="px-2 py-2"
                                        onClick={() => copyToClipboard(suggestion)}
                                      >
                                        <Copy className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Traditional Option */}
                          <div className="space-y-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                                <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">2</span>
                              </div>
                              <div>
                                <h4 className="font-semibold text-blue-600 dark:text-blue-400">Traditional Password</h4>
                                <p className="text-sm text-muted-foreground">Random characters</p>
                              </div>
                            </div>
                            <div className="ml-10 space-y-2">
                              <Button 
                                type="button" 
                                onClick={generateTraditionalPasswords}
                                className="w-full"
                                variant={showTraditional ? "default" : "outline"}
                              >
                                <Zap className="h-4 w-4 mr-2" />
                                {showTraditional ? 'Hide Passwords' : 'Generate Strong Password Options'}
                              </Button>
                              
                              {showTraditional && traditionalPasswords.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Choose one:</p>
                                  {traditionalPasswords.map((password, index) => (
                                    <div key={index} className="flex gap-2">
                                      <button
                                        type="button"
                                        className="flex-1 text-left text-sm px-3 py-2 rounded bg-blue-50 dark:bg-blue-900/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border font-mono transition-colors break-all"
                                        onClick={() => usePassword(password)}
                                      >
                                        {password}
                                      </button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="px-2 py-2"
                                        onClick={() => copyToClipboard(password)}
                                      >
                                        <Copy className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      disabled={isLoading}
                      required
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  
                  <PasswordStrengthIndicator 
                    password={formData.password}
                  />
                </div>

                <div className="grid gap-2">
                  <div className="h-6 flex items-center justify-between">
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  </div>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      disabled={isLoading}
                      required
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  
                  <PasswordMatchIndicator 
                    password={formData.password}
                    confirmPassword={formData.confirmPassword}
                  />
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full mt-8" 
              disabled={isLoading}
              aria-label="Create new user account"
              aria-describedby="Registers new account and creates user database"
              data-tool-action="auth.submitRegistration"
              data-tool-params="name,email,password"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>

            <div className="text-center text-sm">
              Already have an account?{' '}
              <a href="/auth/login" className="underline underline-offset-4">
                Sign in
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}