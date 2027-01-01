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
  const [currentSuggestionIndex, setCurrentSuggestionIndex] = useState(() => Math.floor(Math.random() * 123))
  const [fadeKey, setFadeKey] = useState(0)

  const suggestions = useMemo(() => [
    'Build a fitness app that judges your form using computer vision and existential dread',
    'Create a personal finance dashboard that tells you exactly how broke you\'ll be in retirement', 
    'Design OnlyFans for houseplants (PlantFans) - subscribers pay to watch your succulents grow',
    'Develop an NFT marketplace for screenshots of your own tweets',
    'Build Notion but for ADHD people who will abandon it after 2 weeks anyway',
    'Create a recipe app that only shows meals you can make with 3 ingredients and crushing depression',
    'Design a meditation app that plays the sound of your GitHub contribution graph filling up',
    'Develop Yelp but for rating other people\'s code reviews',
    'Build a home automation system that judges your life choices out loud',
    'Create Duolingo but it teaches you how to explain technical debt to your PM',
    'Design a travel app that only shows places you can afford with your startup salary',
    'Develop Slack but every message is automatically passive-aggressive',
    'Build a portfolio website that crashes when someone actually tries to hire you',
    'Create a habit tracker that sends your failures directly to your mother',
    'Design DoorDash but for emergency therapy sessions at 2am',
    'Develop Zillow but for rating how likely your neighbors are to complain about noise',
    'Build a weather app that includes your ex\'s emotional forecast',
    'Create Spotify but it only plays lo-fi beats while you debug production on Friday night',
    'Design AngelList but specifically for funding your emotional support side projects',
    'Develop Zoom but with a "cry alone" breakout room feature',
    // AI-Generated Suggestions - Batch 1
    'Figma but it automatically adds Comic Sans when you\'re not looking',
    'Pokemon Go but you catch JavaScript errors in the wild and they\'re all TypeError: undefined',
    'API that tells you which of your friends are actually just ChatGPT bots (spoiler: it\'s all of them)',
    'Browser game where you debug other people\'s React components while they judge your life choices',
    'Desktop app that automatically saves everything to your Downloads folder and never lets you find it again',
    'PWA for sharing workout routines that nobody will ever actually do (includes 47 unused gym memberships)',
    'Slack bot that replaces all your messages with "this could have been an email" after 5pm',
    'GitHub but for documenting all the times you said "I\'ll refactor this later" (spoiler: you didn\'t)',
    'Apple Watch app that monitors your stress levels and suggests you should have gone to therapy years ago',
    'API that provides real-time graphs of your regret levels as you buy more Ethereum',
    'Mario but every time you die the game posts your failures to LinkedIn with "thoughts on resilience?"',
    'GDPR compliance tool that generates 47-page privacy policies nobody will read (including yourself)',
    'Mint.com but it just shows a single red line going down while playing sad violin music',
    'Pokemon Go but for collecting technical debt - gotta catch \'em all (spoiler: they\'re breeding)',
    'CI/CD plugin that automatically pushes to main every Friday at 5pm with "YOLO" commit messages',
    'API that returns "Hello World" in 47 languages but they\'re all just increasingly passive-aggressive',
    'Chrome extension that turns all legal documents into "ur fucked lol" with varying degrees of politeness',
    'Kahoot but every wrong answer automatically applies you to 12 MLM schemes',
    'Git visualizer that shows your commit history as a timeline of increasingly desperate weekend commits',
    'Recipe app that only suggests meals made from whatever expired stuff is in your fridge right now',
    'Smart home dashboard that turns off your internet when you\'ve been coding for 14 hours straight (you\'ll thank it later)',
    'VR meditation that generates calming environments until you realize you\'re just procrastinating on that PR review',
    'OCR service that converts your handwritten notes into Markdown but judges your handwriting in the README',
    'Duolingo but every wrong answer makes you explain your career choices to your disappointed Asian parents',
    'VS Code but every time you pair program it live streams your imposter syndrome to Twitch',
    'Receipt scanner that categorizes all expenses as "things I bought instead of going to therapy"',
    'Weather API for farmers that also includes a forecast for how dead your houseplants will be',
    'Civilization VI but you\'re managing a Silicon Valley startup and the aliens are your investors',
    'CLI tool that tests your internet speed and judges you for still using DSL in 2024',
    'Volunteer coordination app that matches you with community service based on your GitHub commit frequency (spoiler: you\'re not helping anyone)',
    'ChatGPT for cover letters that makes you sound desperate in 12 different professional ways',
    'Calendar app that schedules meetings across time zones and automatically includes "sorry I\'m late" in every invite',
    'Goodreads but it matches you with people who will judge you for not finishing Infinite Jest',
    'Sleep tracking app that detects your snoring and automatically orders you a CPAP machine on Amazon',
    'Trivia API that asks "why are you traveling instead of saving for retirement?" based on your location',
    'Google Docs for musicians but every collaboration ends in a heated argument about tempo',
    'Electronics puzzle game where every solution reveals how unemployable you\'d be as an actual engineer',
    'Accessibility compliance tool that generates reports nobody reads while your site remains completely unusable',
    'Hydration app that tracks your water intake and judges you for drinking energy drinks at 3am instead',
    'QR code generator that makes branded codes so ugly even your scanner app gives up and suggests therapy',
    'COVID map that shows vaccination rates and your likelihood of getting canceled for having opinions about them',
    'Leetcode but every bug you fix in the game gets committed directly to production (featuring real consequences!)',
    'CSV dashboard maker that turns your spreadsheet of failures into beautiful visualizations of incompetence',
    'Smartwatch for cyclists that alerts you to traffic lights and your impending mid-life crisis',
    'Blind but for finding someone to explain why your code sucks (mentorship with extra emotional damage)',
    'Pokemon Go but you collect rare bugs from legacy codebases (shiny segfaults are worth 1000 XP)',
    'ML stock predictor trained on WSB sentiment analysis and cocaine-fueled Discord chats',
    'Notion but for mind maps that you\'ll abandon after making one titled "My Life Goals" with no content',
    'Serverless function that sanitizes HTML but introduces 3 new vulnerabilities for every XSS it prevents',
    'Risk but you\'re colonizing Mars and every negotiation is just arguing about who has to debug the oxygen system',
    // Peak TPOT Slop - The Good Stuff 🔥
    'AI nose that makes custom perfumes based on your Twitter sentiment (warning: may smell like desperation)',
    'AR app that shows street art history but mostly just displays "FIRST" comments from 2008',
    'Sound map where everyone uploads their city noise and it just becomes a heat map of motorcycle exhausts and crying',
    'LED floor that responds to footsteps by playing the Vine boom sound effect (advanced users can unlock air horn)',
    'Robot that judges your food waste and automatically orders you a therapist specializing in guilt and climate anxiety',
    'VR disability simulator that makes you experience checking your privilege in real-time (includes haptic feedback)',
    'Weather music generator that turns hurricanes into lo-fi beats and droughts into sad indie acoustic songs',
    'DIY heart monitor that turns your anxiety into kinetic sculptures (featuring the "production deploy on Friday" collection)',
    'Neighborhood energy trading sim where you can buy renewable credits with Dogecoin and everyone argues about NFTs',
    'Algorithmic poetry printer that uses satellite imagery of users\' hometowns to inspire haikus printed on biodegradable paper',
    'Haptic storytelling glove that renders tactile sensations corresponding to narrative events in an audiobook',
    'Digital garden planner that uses computer vision to assess backyard sunlight patterns and recommends optimal plant pairings',
    'Open-source drone swarm choreography platform for synchronized light shows at local festivals',
    'Zero-waste recipe recommender that scans pantry items via OCR and suggests meals that utilize every ingredient before expiration',
    'Interactive braille art gallery where visually impaired visitors experience 3D-printed tactile versions of classic paintings',
    'AI mentor bot that learns a user\'s learning style and schedules microlearning flashcards delivered via smart mirror reflections',
    'Mobile eldritch language decoder that translates ambient electromagnetic noise into cryptic, procedurally generated folklore',
    'Smart bookshelf system that rearranges physical books using motorized shelves based on reading patterns and genre preferences',
    'Collaborative storytelling platform where multiple AI characters co-author a novel in real time, guided by community prompts',
    'Eco-quest AR app that turns local recycling centers into treasure hunts, rewarding participants with digital collectibles tied to real carbon credits',
    'Neurofeedback gaming headset that adapts puzzle difficulty based on real-time focus metrics measured from EEG sensors',
    '3D-printed fashion line that changes shape in response to ambient humidity, showcasing climate-responsive clothing',
    'Public transit lullaby generator that composes short melodies from bus stop arrival times and passenger density data',
    'Wearable translator for animal sounds that uses ML to map pet vocalizations to simple emotional descriptors displayed on a smartwatch',
    'Interactive projection mapping kiosk that lets users design their own constellations, which are then uploaded to a global night-sky database',
    'AI-driven genealogy explorer that visualizes ancestral migrations as animated, immersive timelines in a VR environment',
    'Smart compost bin that uses ultrasonic sensors to detect decomposition stages and sends push notifications for turning or harvesting',
    'Digital empathy mural that uses facial emotion detection to change its colors and patterns based on passerby sentiments',
    'Gamified forest restoration app where volunteers log tree planting events and collectively unlock AR forest growth visualizations',
    'AI-curated indie music radio that blends tracks based on users\' dream journals extracted via natural language processing',
    'Kinetic poetry bench that lights up and vibrates in sync with verses recited by nearby visitors, captured via directional microphones',
    'Robotic tea ceremony assistant that learns a user\'s tea preferences and performs a traditional ceremony with precise temperature control',
    'Open-source planetary health dashboard that aggregates real-time data on air, water, and soil quality for local community action',
    'Multisensory theater rehearsal tool that syncs lighting, scent, and sound cues with script reading to enhance actor immersion',
    'Personalized myth generator that weaves a user\'s life milestones into modern folklore using generative storytelling AI',
    'Virtual tide pool explorer that uses oceanographic data to simulate marine ecosystems for educational marine biology labs',
    'AI-driven wardrobe stylist that reimagines old clothing items into new fashion sketches using generative design algorithms',
    'Community-driven time capsule platform that records digital artifacts to be opened on a specific future date, with blockchain sealing',
    'Microclimate monitor for rooftop gardens that automates irrigation based on sunlight exposure and wind patterns captured by tiny sensors',
    'Smart knitting loom that translates ambient sound frequencies into stitch patterns, creating music-inspired textiles',
    'Crowdsourced language preservation map where speakers upload audio samples of endangered dialects, visualized on an interactive globe',
    'AR guided hiking companion that overlays geological formation info and wildlife identification directly onto the trail view',
    'Digital graffiti wall that allows users to paint with motion capture gloves, saving each stroke as a reversible blockchain transaction',
    'AI therapist chatbot that adapts its conversational tone based on user facial microexpressions captured via webcam',
    'Real-time political sentiment visualizer that turns live Twitter feeds into animated cityscape silhouettes reflecting public mood',
    'Interactive museum exhibit where visitors\' heart rate data influences the speed and tone of historical reenactment videos',
    'Scented QR code system that releases faint aromas when scanned, creating multisensory marketing experiences',
    'Personal climate compensation tracker that calculates individual carbon footprints and suggests offset activities gamified as quests',
    'Smart prosthetic limb that learns user gait patterns and adjusts resistance to improve balance during varied terrain navigation',
    'AI-powered dream journal analyzer that discovers recurring symbols and suggests creative writing prompts based on subconscious themes',
    'Collaborative open-source map of quiet spots in cities, generated from crowd-sourced decibel measurements and visualized as calm zones'
  ], [])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSuggestionIndex(prev => {
        // Get next random index (different from current)
        let newIndex = Math.floor(Math.random() * suggestions.length)
        while (newIndex === prev && suggestions.length > 1) {
          newIndex = Math.floor(Math.random() * suggestions.length)
        }
        return newIndex
      })
      setFadeKey(prev => prev + 1)
    }, 9000)
    
    return () => clearInterval(interval)
  }, [suggestions])

  return (
    <div className="flex justify-center mt-3 mb-2">
      <button
        key={fadeKey}
        onClick={() => onSuggestionClick(suggestions[currentSuggestionIndex])}
        className="text-xs px-3 py-1.5 bg-primary/10 hover:bg-primary/20 border border-primary/20 hover:border-primary/30 rounded-full text-primary hover:text-primary/90 transition-all duration-700 hover:scale-105 cursor-pointer"
        style={{
          animation: 'slideUpBounceSettle 1.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards'
        }}
      >
        {suggestions[currentSuggestionIndex]}
      </button>
    </div>
  )
}

export default function Home() {
  const { data: session, status } = useSession()
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [estimation, setEstimation] = useState(null)
  const [estimating, setEstimating] = useState(false)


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
    { icon: Brain, title: 'AI-Powered*', desc: '*AI is just a fancy autocomplete that somehow works' },
    { icon: Zap, title: 'Lightning Fast', desc: 'Next.js 15 goes brrrrr (when it actually compiles)' },
    { icon: Users, title: 'Team "Collaboration"', desc: 'Real-time tools for arguing about semicolons' },
    { icon: Shield, title: 'Self-Host Ready', desc: 'Break your own server instead of ours' },
    { icon: Smartphone, title: 'Mobile First', desc: 'Perfect for checking why prod is down at 3am' },
    { icon: Palette, title: '35+ Themes', desc: 'Beautiful ways to procrastinate on actual work' }
  ]

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20"
      role="main"
      aria-label="TADA project management platform homepage"
      data-tool-context="homepage,demo,ai-estimation"
    >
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
      <section className="relative px-4 py-12 sm:py-20">
        <div className="container mx-auto text-center">
          <div className="animate-fade-in-up">
            <h1 className="mb-4 animate-bounce-subtle text-5xl font-black text-foreground sm:mb-6 sm:text-7xl md:text-8xl">
              TADA
            </h1>
            <p className="mb-4 animate-fade-in-up text-xl text-muted-foreground delay-200 sm:text-2xl md:text-3xl">
              AI-Powered <span className="line-through">Chaos</span> Project Management <span className="text-primary font-bold">Slop</span>
            </p>
            <p className="mx-auto mb-8 max-w-2xl animate-fade-in-up text-base text-muted-foreground delay-400 sm:mb-12 sm:text-lg">
              Far beyond todo lists. Complete project lifecycle management with AI estimation, 
              team collaboration, time tracking, billing, and advanced analytics. Self-host for small teams.
            </p>
          </div>

          <div className="mb-12 flex animate-fade-in-up flex-col justify-center gap-4 delay-600 sm:mb-20 sm:flex-row">
            {session ? (
              <Button size="lg" asChild className="w-full animate-pulse-glow px-8 py-4 text-lg sm:w-auto">
                <Link href="/dashboard">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Go to Dashboard
                </Link>
              </Button>
            ) : (
              <>
                <Button size="lg" asChild className="w-full animate-pulse-glow px-8 py-4 text-lg sm:w-auto">
                  <Link href="/auth/register">
                    <Sparkles className="mr-2 h-5 w-5" />
                    Join Open Beta
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="w-full px-8 py-4 text-lg sm:w-auto">
                  <Link href="/auth/login">Sign In</Link>
                </Button>
              </>
            )}
          </div>

          {/* Live AI Demo */}
          <div className="mb-12 grid gap-6 sm:mb-20 sm:gap-8 lg:grid-cols-3">
            {/* Main AI Demo */}
            <div className="lg:col-span-2">
              <Card className="animate-fade-in-up delay-800 border-primary/20 shadow-2xl h-full">
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center justify-center gap-2 text-xl sm:text-2xl">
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
                        aria-label="Project description for AI estimation"
                        aria-describedby="Describe your project to get AI-powered time estimates and task breakdowns"
                        data-tool-action="ai.inputProjectDescription"
                        data-tool-params="description"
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
                    aria-label="Generate AI project estimation"
                    aria-describedby="Analyzes project complexity and generates detailed time estimates with task breakdown"
                    data-tool-action="ai.generateEstimation"
                    data-tool-params="description,creativity"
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
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="min-w-0 break-words text-lg font-bold text-primary">
                              {estimation.projectName || 'AI Generated Project'}
                            </h3>
                            <div className="flex flex-wrap gap-2">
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
                            <div className="prose prose-sm dark:prose-invert max-w-none text-left">
                              <div className="text-xs leading-relaxed space-y-2 text-left" 
                                   dangerouslySetInnerHTML={{ 
                                     __html: estimation.projectSummary
                                       .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-primary">$1</strong>')
                                       .replace(/• /g, '<span class="text-primary">•</span> ')
                                       .replace(/🚀|✨|🎯|💡/g, '<span class="text-lg">$&</span>')
                                       .split('\n\n')
                                       .map(paragraph => `<p class="mb-2 text-left">${paragraph}</p>`)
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
                          <div className="grid grid-cols-3 gap-2 sm:gap-3">
                            <div className="rounded-lg border bg-card p-2 text-center sm:p-3">
                              <div className="text-lg font-bold text-green-700 dark:text-green-400 sm:text-xl">
                                {estimation.timeEstimate?.minimum ? estimation.timeEstimate.minimum + 'h' : '??'}
                              </div>
                              <div className="text-xs text-green-600 dark:text-green-400">Best Case</div>
                            </div>
                            <div className="rounded-lg border bg-card p-2 text-center sm:p-3">
                              <div className="text-lg font-bold text-primary sm:text-xl">
                                {estimation.timeEstimate?.hours ? estimation.timeEstimate.hours + 'h' : estimation.timeEstimate?.total ? estimation.timeEstimate.total + 'h' : '??'}
                              </div>
                              <div className="text-xs text-primary/80">Most Likely</div>
                            </div>
                            <div className="rounded-lg border bg-card p-2 text-center sm:p-3">
                              <div className="text-lg font-bold text-orange-700 dark:text-orange-400 sm:text-xl">
                                {estimation.timeEstimate?.maximum ? estimation.timeEstimate.maximum + 'h' : '??'}
                              </div>
                              <div className="text-xs text-orange-600 dark:text-orange-400">Worst Case</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-2 mt-2 border-t">
                            <span className="text-xs text-muted-foreground">Confidence Level:</span>
                            <span className={`font-semibold text-xs ${estimation.confidence >= 8 ? 'text-green-600 dark:text-green-400' : estimation.confidence >= 6 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
                              {estimation.confidence ? estimation.confidence + '/10' : '??/10'}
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
                                <div key={task.id} className="border rounded-lg p-3 bg-card text-left">
                                  <div className="mb-2 flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1 text-left">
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
                                      <p className="text-xs text-muted-foreground text-left">{task.description}</p>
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
                                <Card className="border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20">
                                  <CardContent className="p-4">
                                    <h5 className="font-medium text-green-600 dark:text-green-400 flex items-center gap-2 text-sm mb-3">
                                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                      Strengths
                                    </h5>
                                    <div className="space-y-2">
                                      {estimation.swot.strengths.map((strength, index) => (
                                        <div key={index} className="text-xs text-left leading-relaxed">{strength}</div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                              
                              {/* Weaknesses */}
                              {estimation.swot.weaknesses && estimation.swot.weaknesses.length > 0 && (
                                <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
                                  <CardContent className="p-4">
                                    <h5 className="font-medium text-red-600 dark:text-red-400 flex items-center gap-2 text-sm mb-3">
                                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                      Weaknesses
                                    </h5>
                                    <div className="space-y-2">
                                      {estimation.swot.weaknesses.map((weakness, index) => (
                                        <div key={index} className="text-xs text-left leading-relaxed">{weakness}</div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                              
                              {/* Opportunities */}
                              {estimation.swot.opportunities && estimation.swot.opportunities.length > 0 && (
                                <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
                                  <CardContent className="p-4">
                                    <h5 className="font-medium text-blue-600 dark:text-blue-400 flex items-center gap-2 text-sm mb-3">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                      Opportunities
                                    </h5>
                                    <div className="space-y-2">
                                      {estimation.swot.opportunities.map((opportunity, index) => (
                                        <div key={index} className="text-xs text-left leading-relaxed">{opportunity}</div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                              
                              {/* Threats */}
                              {estimation.swot.threats && estimation.swot.threats.length > 0 && (
                                <Card className="border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/20">
                                  <CardContent className="p-4">
                                    <h5 className="font-medium text-orange-600 dark:text-orange-400 flex items-center gap-2 text-sm mb-3">
                                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                      Threats
                                    </h5>
                                    <div className="space-y-2">
                                      {estimation.swot.threats.map((threat, index) => (
                                        <div key={index} className="text-xs text-left leading-relaxed">{threat}</div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Quick Actions */}
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <Button 
                          onClick={handleCreateProject} 
                          className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                          aria-label="Create project from AI estimation"
                          aria-describedby="Register and create a new project with AI-generated tasks and timeline"
                          data-tool-action="project.createFromEstimation"
                          data-tool-params="estimation,tasks,timeline"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" aria-hidden="true" />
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
                    Why Our AI Rocks (Allegedly)
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Analyzes complexity like a caffeinated PM</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Trained on 10,000+ abandoned side projects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Accounts for &quot;quick refactor&quot; that takes 3 months</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Predicts scope creep and existential dread</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>85% accurate at being wildly optimistic</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              
              <Card className="animate-fade-in-up delay-1200 border-primary/20">
                <CardContent className="p-4">
                  <h3 className="font-bold text-primary mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Instant Regrets
                  </h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <BarChart className="h-3 w-3 text-blue-500" />
                      <span>Overconfident client proposals</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Users className="h-3 w-3 text-green-500" />
                      <span>False sense of team security</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield className="h-3 w-3 text-purple-500" />
                      <span>Risk amplification through ignorance</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Smartphone className="h-3 w-3 text-orange-500" />
                      <span>Aggressive deadline commitments</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Palette className="h-3 w-3 text-pink-500" />
                      <span>Scope explosion validation</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-muted/5 px-4 py-12 sm:py-20">
        <div className="container mx-auto">
          <h2 className="mb-8 animate-fade-in-up text-center text-2xl font-bold sm:mb-16 sm:text-4xl">
            Why Choose TADA? (Because You Hate Yourself)
          </h2>
          <div className="grid gap-4 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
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
      <section className="bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 px-4 py-12 sm:py-20">
        <div className="container mx-auto">
          <div className="mb-8 text-center sm:mb-12">
            <h2 className="mb-3 text-2xl font-bold sm:mb-4 sm:text-4xl">Open Beta Slop</h2>
            <p className="text-base text-muted-foreground sm:text-xl">Join early access to barely-functional project management</p>
          </div>
          
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {/* Core Features */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-primary flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                Live Now (Kinda)
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  AI Project Overestimation
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Smart Task Breakdown (Into Chaos)
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  35+ Ways to Procrastinate
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Real-time Disappointment
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-chart-2 rounded-full"></div>
                  Mobile-First Existential Crisis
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
      <section className="px-4 py-12 sm:py-20">
        <div className="container mx-auto text-center">
          <h2 className="mb-4 animate-fade-in-up text-2xl font-bold sm:mb-6 sm:text-4xl">
            Ready to Transform Your Projects?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl animate-fade-in-up text-base text-muted-foreground delay-200 sm:mb-12 sm:text-xl">
            Join thousands of teams using TADA for complete project lifecycle management - from AI estimation to delivery.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up delay-400">
            {session ? (
              <Button size="lg" asChild className="w-full animate-pulse-glow px-8 py-6 text-lg sm:w-auto sm:px-12">
                <Link href="/dashboard">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Go to Dashboard
                </Link>
              </Button>
            ) : (
              <Button size="lg" asChild className="w-full animate-pulse-glow px-8 py-6 text-lg sm:w-auto sm:px-12">
                <Link href="/auth/register">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Join Open Beta
                </Link>
              </Button>
            )}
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
        
        @keyframes slideUpBounceSettle {
          0% { 
            transform: translateY(50px); 
            opacity: 0; 
          }
          60% { 
            transform: translateY(-10px); 
            opacity: 1; 
          }
          80% { 
            transform: translateY(5px); 
          }
          100% { 
            transform: translateY(0); 
            opacity: 1; 
          }
        }
      `}</style>
    </div>
  )
}
