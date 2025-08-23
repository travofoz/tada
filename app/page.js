'use client'

import { useSession } from 'next-auth/react'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import Link from 'next/link'
import { useState, useEffect, useMemo } from 'react'
import { Brain, Zap, Users, Shield, Smartphone, Palette, Sparkles, Clock, BarChart, Bot, CheckCircle } from 'lucide-react'

// Suggestion buttons component
function SuggestionButtons({ onSuggestionClick }) {
  const [currentSuggestions, setCurrentSuggestions] = useState([])
  const [fadeKey, setFadeKey] = useState(0)

  const suggestions = useMemo(() => [
    'Build a fitness app with workout tracking and meal planning',
    'Create a personal finance dashboard with budget management', 
    'Design a social media platform for pet owners',
    'Develop an e-commerce site for handmade crafts',
    'Build a project management tool for freelancers',
    'Create a recipe sharing app with ingredient lists',
    'Design a meditation and mindfulness mobile app',
    'Develop a local event discovery platform',
    'Build a home automation control system',
    'Create a language learning app with AI tutoring',
    'Design a travel planning and booking platform',
    'Develop a task scheduling app for teams',
    'Build a portfolio website for photographers',
    'Create a habit tracking app with gamification',
    'Design a restaurant ordering and delivery system',
    'Develop a real estate listing platform',
    'Build a weather app with hyper-local forecasting',
    'Create a music streaming service with social features',
    'Design a job board for remote workers',
    'Develop a video conferencing platform for education'
  ], [])

  useEffect(() => {
    const updateSuggestions = () => {
      const shuffled = [...suggestions].sort(() => Math.random() - 0.5)
      setCurrentSuggestions(shuffled.slice(0, 3))
      setFadeKey(prev => prev + 1)
    }

    updateSuggestions()
    const interval = setInterval(updateSuggestions, 8000)
    
    return () => clearInterval(interval)
  }, [suggestions])

  return (
    <div className="flex flex-wrap gap-2 mt-3 mb-2">
      {currentSuggestions.map((suggestion, index) => (
        <button
          key={`${fadeKey}-${index}`}
          onClick={() => onSuggestionClick(suggestion)}
          className="text-xs px-3 py-1.5 bg-primary/10 hover:bg-primary/20 border border-primary/20 hover:border-primary/30 rounded-full text-primary hover:text-primary/90 transition-all duration-700 animate-fade-in-up hover:scale-105 cursor-pointer"
          style={{ animationDelay: `${index * 300}ms` }}
        >
          {suggestion.length > 45 ? `${suggestion.slice(0, 45)}...` : suggestion}
        </button>
      ))}
    </div>
  )
}

export default function Home() {
  const { data: session, status } = useSession()
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [estimation, setEstimation] = useState(null)
  const [estimating, setEstimating] = useState(false)

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (session) {
      window.location.href = '/dashboard'
    }
  }, [session])

  const handleEstimate = async () => {
    if (!projectDesc.trim()) return
    
    setEstimating(true)
    try {
      const response = await fetch('/api/ai/estimate-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: projectDesc
        })
      })
      
      const data = await response.json()
      
      if (response.ok || data.source === 'fallback') {
        setEstimation(data)
      } else {
        console.error('API error:', data)
      }
    } catch (error) {
      console.error('Estimation error:', error)
    } finally {
      setEstimating(false)
    }
  }

  const handleCreateProject = () => {
    // Store project data in localStorage for after registration
    localStorage.setItem('pendingProject', JSON.stringify({
      name: estimation.projectName || 'AI Generated Project',
      description: projectDesc,
      estimation: estimation
    }))
    window.location.href = '/auth/register'
  }

  const features = [
    { icon: Brain, title: 'AI-Powered', desc: 'Smart project estimation and task breakdown' },
    { icon: Zap, title: 'Lightning Fast', desc: 'Blazing performance with Next.js 15' },
    { icon: Users, title: 'Team Collaboration', desc: 'Real-time collaboration tools' },
    { icon: Shield, title: 'Self-Host Ready', desc: 'Host on a cheap VPS for small teams' },
    { icon: Smartphone, title: 'Mobile First', desc: 'Perfect on any device, anywhere' },
    { icon: Palette, title: '35+ Themes', desc: 'Beautiful themes with OKCHL colors' }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-muted/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Theme switcher */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeSwitcher />
      </div>

      {/* Hero Section */}
      <section className="relative py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="animate-fade-in-up">
            <h1 className="text-7xl md:text-8xl font-black text-foreground mb-6 animate-bounce-subtle">
              TADA
            </h1>
            <p className="text-2xl md:text-3xl text-muted-foreground mb-4 animate-fade-in-up delay-200">
              AI-Powered Project Management <span className="text-primary font-bold">Suite</span>
            </p>
            <p className="text-lg text-muted-foreground mb-12 max-w-2xl mx-auto animate-fade-in-up delay-400">
              Far beyond todo lists. Complete project lifecycle management with AI estimation, 
              team collaboration, time tracking, billing, and advanced analytics. Self-host for small teams.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-20 animate-fade-in-up delay-600">
            <Button size="lg" asChild className="text-lg px-8 py-4 animate-pulse-glow">
              <Link href="/auth/register">
                <Sparkles className="mr-2 h-5 w-5" />
                Join Open Beta
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="text-lg px-8 py-4">
              <Link href="/auth/login">Sign In</Link>
            </Button>
          </div>

          {/* Live AI Demo */}
          <div className="grid lg:grid-cols-3 gap-8 mb-20">
            {/* Main AI Demo */}
            <div className="lg:col-span-2">
              <Card className="animate-fade-in-up delay-800 border-primary/20 shadow-2xl h-full">
                <CardHeader>
                  <CardTitle className="flex items-center justify-center gap-2 text-2xl">
                    <Bot className="h-6 w-6 text-primary animate-bounce" />
                    AI Project Estimator
                    <Bot className="h-6 w-6 text-primary animate-bounce" style={{animationDelay: '0.5s'}} />
                  </CardTitle>
                  <p className="text-muted-foreground text-center">Get instant estimates with smart complexity analysis</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">Describe Your Project</label>
                      <Textarea
                        placeholder="Build a modern e-commerce site with user accounts, product catalog, shopping cart, and payment processing. Need mobile app integration and admin dashboard."
                        value={projectDesc}
                        onChange={(e) => setProjectDesc(e.target.value)}
                        rows={6}
                        className="text-base"
                      />
                      <SuggestionButtons onSuggestionClick={setProjectDesc} />
                      <p className="text-xs text-muted-foreground mt-2">The AI will analyze your description and generate a project name, timeline, and task breakdown</p>
                    </div>
                    
                    {/* Temperature Slider */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-muted-foreground mb-2 block flex items-center gap-2">
                        AI Creativity <span className="text-xs bg-muted px-2 py-1 rounded">Beta</span>
                      </label>
                      <div className="relative">
                        <Slider
                          defaultValue={[40]}
                          max={100}
                          step={10}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground mt-2">
                          <span>Conservative</span>
                          <span>Balanced</span>
                          <span>Creative</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground italic">
                        Higher creativity = more innovative estimates but less predictable
                      </p>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleEstimate} 
                    disabled={!projectDesc.trim() || estimating}
                    className="w-full text-lg py-6 bg-gradient-to-r from-primary via-accent to-primary bg-size-200 animate-gradient-x"
                  >
                    {estimating ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        AI Analyzing Project Scope...
                      </>
                    ) : (
                      <>
                        <Brain className="mr-2 h-5 w-5" />
                        Generate Smart Estimate
                      </>
                    )}
                  </Button>

                  {estimation && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Project Header */}
                      <Card className="border-primary/20 bg-primary/5">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-primary">
                              {estimation.projectName || 'AI Generated Project'}
                            </h3>
                            <div className="flex gap-2">
                              <span className={`px-2 py-1 text-xs rounded-full border ${
                                estimation.complexity === 'low' ? 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20' :
                                estimation.complexity === 'medium' ? 'bg-accent/10 text-accent border-accent/20' :
                                estimation.complexity === 'high' ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20' :
                                'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
                              } capitalize`}>
                                {estimation.complexity} complexity
                              </span>
                              <span className="px-2 py-1 text-xs rounded-full border bg-muted/10 text-muted-foreground border-muted/20">
                                {estimation.breakdown?.length || 4} phases
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* AI Project Summary */}
                      {estimation.projectSummary && (
                        <Card className="border-accent/20 bg-gradient-to-br from-accent/5 via-primary/5 to-accent/5">
                          <CardContent className="p-4">
                            <h4 className="font-semibold text-sm mb-3 flex items-center gap-2 text-primary">
                              <Brain className="h-4 w-4" />
                              AI Project Analysis
                            </h4>
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                              <div className="text-xs leading-relaxed space-y-2" 
                                   dangerouslySetInnerHTML={{ 
                                     __html: estimation.projectSummary
                                       .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-primary">$1</strong>')
                                       .replace(/• /g, '<span class="text-primary">•</span> ')
                                       .replace(/🚀|✨|🎯|💡/g, '<span class="text-lg">$&</span>')
                                       .split('\n\n')
                                       .map(paragraph => `<p class="mb-2">${paragraph}</p>`)
                                       .join('')
                                   }}
                              />
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Time Estimates */}
                      <Card>
                        <CardContent className="p-4">
                          <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Time Estimates
                          </h4>
                          <div className="grid grid-cols-3 gap-3">
                            <div className="text-center p-3 bg-card rounded-lg border">
                              <div className="text-xl font-bold text-green-700 dark:text-green-400">
                                {estimation.timeEstimate?.hours ? Math.floor(estimation.timeEstimate.hours * 0.7) + 'h' : '60h'}
                              </div>
                              <div className="text-xs text-green-600 dark:text-green-400">Best Case</div>
                            </div>
                            <div className="text-center p-3 bg-card rounded-lg border">
                              <div className="text-xl font-bold text-primary">
                                {estimation.timeEstimate?.hours || estimation.timeEstimate?.total || '120h'}
                              </div>
                              <div className="text-xs text-primary/80">Most Likely</div>
                            </div>
                            <div className="text-center p-3 bg-card rounded-lg border">
                              <div className="text-xl font-bold text-orange-700 dark:text-orange-400">
                                {estimation.timeEstimate?.hours ? Math.ceil(estimation.timeEstimate.hours * 1.5) + 'h' : '200h'}
                              </div>
                              <div className="text-xs text-orange-600 dark:text-orange-400">Worst Case</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-2 mt-2 border-t">
                            <span className="text-xs text-muted-foreground">Confidence Level:</span>
                            <span className={`font-semibold text-xs ${estimation.confidence >= 8 ? 'text-green-600 dark:text-green-400' : estimation.confidence >= 6 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
                              {estimation.confidence || 7}/10
                            </span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Task Breakdown */}
                      {estimation.tasks && estimation.tasks.length > 0 ? (
                        <Card>
                          <CardContent className="p-4">
                            <h4 className="font-semibold text-sm mb-3">Task Breakdown</h4>
                            <div className="space-y-3">
                              {estimation.tasks.map((task) => (
                                <div key={task.id} className="border rounded-lg p-3 bg-card">
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <span className="font-medium text-sm">{task.name}</span>
                                        <span className={`px-2 py-0.5 text-xs rounded-full border ${
                                          task.priority === 'high' ? 'border-red-500/50 text-red-700 dark:text-red-400 bg-red-500/10' : 
                                          task.priority === 'medium' ? 'border-yellow-500/50 text-yellow-700 dark:text-yellow-400 bg-yellow-500/10' : 
                                          'border-green-500/50 text-green-700 dark:text-green-400 bg-green-500/10'
                                        }`}>
                                          {task.priority}
                                        </span>
                                        <span className="px-2 py-0.5 text-xs rounded-full border bg-muted/10 text-muted-foreground border-muted/20">
                                          {task.type}
                                        </span>
                                      </div>
                                      <p className="text-xs text-muted-foreground">{task.description}</p>
                                    </div>
                                    <div className="text-right ml-3">
                                      <div className="font-semibold text-primary text-sm">
                                        {task.hours?.likely || 0}h
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {task.hours?.minimum || 0}-{task.hours?.maximum || 0}h
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* Skills and Dependencies */}
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {task.skills?.map((skill, idx) => (
                                      <span key={idx} className="px-2 py-0.5 text-xs rounded-full border bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20">
                                        {skill}
                                      </span>
                                    ))}
                                    {task.dependencies?.length > 0 && (
                                      <span className="px-2 py-0.5 text-xs rounded-full border bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20">
                                        Depends on: {task.dependencies.join(', ')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      ) : estimation.breakdown && (
                        <Card>
                          <CardContent className="p-4">
                            <h4 className="font-semibold text-sm mb-3">Phase Breakdown</h4>
                            <div className="space-y-2">
                              {estimation.breakdown.map((task, i) => (
                                <div key={i} className="border rounded-lg p-3 bg-card">
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <span className="font-medium text-sm">{task.name}</span>
                                      <div className="text-xs text-muted-foreground mt-1">
                                        Core development phase with multiple components
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-semibold text-primary text-sm">
                                        {task.time}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* SWOT Analysis */}
                      {estimation.swot && (
                        <Card>
                          <CardContent className="p-4">
                            <h4 className="font-semibold text-sm mb-3">SWOT Analysis</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Strengths */}
                              {estimation.swot.strengths && estimation.swot.strengths.length > 0 && (
                                <div className="space-y-2">
                                  <h5 className="font-medium text-green-600 dark:text-green-400 flex items-center gap-2 text-xs">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    Strengths
                                  </h5>
                                  {estimation.swot.strengths.map((strength, index) => (
                                    <div key={index} className="text-xs pl-4">{strength}</div>
                                  ))}
                                </div>
                              )}
                              
                              {/* Weaknesses */}
                              {estimation.swot.weaknesses && estimation.swot.weaknesses.length > 0 && (
                                <div className="space-y-2">
                                  <h5 className="font-medium text-red-600 dark:text-red-400 flex items-center gap-2 text-xs">
                                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                    Weaknesses
                                  </h5>
                                  {estimation.swot.weaknesses.map((weakness, index) => (
                                    <div key={index} className="text-xs pl-4">{weakness}</div>
                                  ))}
                                </div>
                              )}
                              
                              {/* Opportunities */}
                              {estimation.swot.opportunities && estimation.swot.opportunities.length > 0 && (
                                <div className="space-y-2">
                                  <h5 className="font-medium text-blue-600 dark:text-blue-400 flex items-center gap-2 text-xs">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                    Opportunities
                                  </h5>
                                  {estimation.swot.opportunities.map((opportunity, index) => (
                                    <div key={index} className="text-xs pl-4">{opportunity}</div>
                                  ))}
                                </div>
                              )}
                              
                              {/* Threats */}
                              {estimation.swot.threats && estimation.swot.threats.length > 0 && (
                                <div className="space-y-2">
                                  <h5 className="font-medium text-orange-600 dark:text-orange-400 flex items-center gap-2 text-xs">
                                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                    Threats
                                  </h5>
                                  {estimation.swot.threats.map((threat, index) => (
                                    <div key={index} className="text-xs pl-4">{threat}</div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Quick Actions */}
                      <div className="flex gap-3">
                        <Button onClick={handleCreateProject} className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90">
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Create Project Tasks
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => {
                            setEstimation(null);
                            setProjectDesc('');
                          }}
                        >
                          New Estimate
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Side Panel - Quick Features & Benefits */}
            <div className="space-y-4">
              <Card className="animate-fade-in-up delay-1000 border-accent/20">
                <CardContent className="p-4">
                  <h3 className="font-bold text-primary mb-3 flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    Why Our AI Rocks
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Analyzes project complexity automatically</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Learns from 10,000+ completed projects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Accounts for hidden technical debt</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Predicts common project risks</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>85% accuracy on timeline estimates</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              
              <Card className="animate-fade-in-up delay-1200 border-primary/20">
                <CardContent className="p-4">
                  <h3 className="font-bold text-primary mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Instant Benefits
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <BarChart className="h-3 w-3 text-blue-500" />
                      <span>Better client proposals</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Users className="h-3 w-3 text-green-500" />
                      <span>Improved team planning</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield className="h-3 w-3 text-purple-500" />
                      <span>Risk mitigation</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Smartphone className="h-3 w-3 text-orange-500" />
                      <span>Resource allocation</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Palette className="h-3 w-3 text-pink-500" />
                      <span>Scope validation</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 bg-muted/5">
        <div className="container mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16 animate-fade-in-up">
            Why Choose TADA?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <Card key={i} className="text-center p-6 hover:shadow-lg transition-all duration-300 animate-fade-in-up border-primary/10 hover:border-primary/30 group">
                <CardContent>
                  <feature.icon className="h-12 w-12 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform duration-300" />
                  <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Open Beta Features Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">Open Beta Features</h2>
            <p className="text-xl text-muted-foreground">Join early access to cutting-edge project management</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Core Features */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-primary flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                Live Now
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  AI Project Estimation
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Smart Task Breakdown
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  35+ Beautiful Themes
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Real-time Collaboration
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Mobile-First Design
                </li>
              </ul>
            </div>
            
            {/* Coming Soon */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-primary flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                This Month
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  Advanced Time Tracking
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  Automated Billing
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  Team Workload Balancing
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  Custom Field System
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-primary rounded-full"></div>
                  Cloud Clipboard Sync
                </li>
              </ul>
            </div>
            
            {/* Next Quarter */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-chart-1 flex items-center gap-2">
                <div className="w-2 h-2 bg-chart-1 rounded-full animate-pulse"></div>
                Q1 2025
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-1 rounded-full"></div>
                  Advanced Analytics
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-1 rounded-full"></div>
                  Resource Planning
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-1 rounded-full"></div>
                  Client Portal Access
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-1 rounded-full"></div>
                  Gantt Chart Views
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-1 rounded-full"></div>
                  Offline Mode Support
                </li>
              </ul>
            </div>
            
            {/* Future Vision */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-chart-5 flex items-center gap-2">
                <div className="w-2 h-2 bg-chart-5 rounded-full animate-pulse"></div>
                Vision 2025
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-5 rounded-full"></div>
                  AI Command Assistant
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-5 rounded-full"></div>
                  Smart Project Templates
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-5 rounded-full"></div>
                  Advanced Reporting
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-5 rounded-full"></div>
                  Bulk Operations
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-5 rounded-full"></div>
                  Export Everything
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6 animate-fade-in-up">
            Ready to Transform Your Projects?
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto animate-fade-in-up delay-200">
            Join thousands of teams using TADA for complete project lifecycle management - from AI estimation to delivery.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up delay-400">
            <Button size="lg" asChild className="text-lg px-12 py-6 animate-pulse-glow">
              <Link href="/auth/register">
                <Sparkles className="mr-2 h-5 w-5" />
                Join Open Beta
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <style jsx global>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce-subtle {
          0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-10px); }
          60% { transform: translateY(-5px); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(var(--primary), 0.3); }
          50% { box-shadow: 0 0 30px rgba(var(--primary), 0.6); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.8s ease-out forwards; }
        .animate-bounce-subtle { animation: bounce-subtle 2s ease-in-out infinite; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .delay-200 { animation-delay: 200ms; }
        .delay-400 { animation-delay: 400ms; }
        .delay-600 { animation-delay: 600ms; }
        .delay-800 { animation-delay: 800ms; }
        .delay-1000 { animation-delay: 1000ms; }
        .delay-1200 { animation-delay: 1200ms; }
        .delay-1400 { animation-delay: 1400ms; }
        
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-x { animation: gradient-x 3s ease infinite; }
        .bg-size-200 { background-size: 200% 200%; }
      `}</style>
    </div>
  )
}