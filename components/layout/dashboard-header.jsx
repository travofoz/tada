'use client'

import { useState } from 'react'
import { Menu, Brain } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { GlobalSearch } from '@/components/search/global-search'
import { ClipboardWidget } from '@/components/clipboard/clipboard-widget'
import { AIAssistantChat } from '@/components/ai/ai-assistant-chat'
import { QuickTaskWidget } from '@/components/tasks/quick-task-widget'
import { useSession, signOut } from 'next-auth/react'

export function DashboardHeader({ 
  title = "Dashboard", 
  onMobileMenuToggle,
  showMobileMenu = false 
}) {
  const { data: session } = useSession()
  const [aiChatOpen, setAiChatOpen] = useState(false)
  
  const userInitials = session?.user?.email 
    ? session.user.email.substring(0, 2).toUpperCase()
    : "U"

  const userRole = session?.user?.role || "user"

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="flex h-16 items-center gap-4 px-4 md:px-6">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onMobileMenuToggle}
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Mobile brand */}
        <div className="flex items-center gap-2 md:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-bold">
            T
          </div>
          <span className="font-semibold">tada</span>
        </div>

        {/* Page title */}
        <h1 className="text-lg font-semibold md:text-xl lg:text-2xl flex-1 md:flex-none">
          {title}
        </h1>

        {/* Search bar */}
        <div className="hidden md:block flex-1 max-w-md mx-4">
          <GlobalSearch />
        </div>

        {/* Spacer for desktop */}
        <div className="hidden md:flex flex-1" />

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          {/* Quick Task widget */}
          <QuickTaskWidget />

          {/* AI Assistant button */}
          <Button
            variant={aiChatOpen ? "default" : "ghost"}
            size="sm"
            onClick={() => setAiChatOpen(!aiChatOpen)}
            className="relative"
          >
            <Brain className="h-4 w-4 mr-1" />
            AI
            {aiChatOpen && (
              <div className="absolute -top-1 -right-1 h-2 w-2 bg-primary rounded-full" />
            )}
          </Button>

          {/* Role badge */}
          <Badge 
            variant={userRole === 'admin' ? 'destructive' : 'secondary'}
            className="hidden sm:inline-flex capitalize"
          >
            {userRole}
          </Badge>

          {/* Clipboard widget */}
          <ClipboardWidget onOpenFullPanel={() => window.location.href = '/clipboard'} />

          {/* Theme selector */}
          <ThemeSwitcher />

          {/* Sign out button */}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={async () => {
              await signOut({ redirect: false })
              window.location.href = '/'
            }}
          >
            Sign Out
          </Button>

        </div>
      </div>

      {/* AI Assistant Chat */}
      <AIAssistantChat 
        isOpen={aiChatOpen} 
        onClose={() => setAiChatOpen(false)} 
      />
    </header>
  )
}