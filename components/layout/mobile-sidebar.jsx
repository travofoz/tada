'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { useSession, signOut } from 'next-auth/react'
import { dashboardNavigation } from '@/lib/config/dashboard-navigation'
import { QuickTaskWidget } from '@/components/tasks/quick-task-widget'
import { ClipboardWidget } from '@/components/clipboard/clipboard-widget'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { cn } from '@/lib/utils'

export function MobileSidebar({ 
  isOpen, 
  onClose 
}) {
  const pathname = usePathname()
  const { data: session } = useSession()

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent body scroll
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  // Close on navigation
  const handleLinkClick = () => {
    onClose()
  }

  const handleSignOut = async () => {
    onClose()
    await signOut({ redirect: false })
    window.location.href = '/'
  }

  const renderNavGroup = (items, title) => (
    <div className="space-y-1">
      {title && (
        <div className="px-4 py-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {title}
          </h2>
        </div>
      )}
      {items.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.url
        
        return (
          <Link key={item.url} href={item.url} onClick={handleLinkClick}>
            <div
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-base transition-all hover:bg-muted hover:text-foreground",
                isActive && "bg-primary text-primary-foreground font-medium"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="flex-1">{item.title}</span>
              {item.badge && (
                <Badge variant="secondary" className="text-xs">
                  {item.badge}
                </Badge>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40 bg-black/50 md:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed left-0 top-0 z-50 h-dvh w-[min(20rem,85vw)] bg-background border-r shadow-lg md:hidden">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b p-4">
            <Link href="/dashboard" className="flex items-center gap-2" onClick={handleLinkClick}>
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-bold">
                T
              </div>
              <span className="text-lg font-semibold">tada</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-5 w-5" />
              <span className="sr-only">Close menu</span>
            </Button>
          </div>

          {/* Navigation */}
          <div className="min-h-0 flex-1 overflow-y-auto py-4">
            <div className="space-y-4">
              {/* Main navigation */}
              <div>
                {renderNavGroup(dashboardNavigation.main)}
              </div>

              <Separator />

              {/* Secondary navigation */}
              <div>
                {renderNavGroup(dashboardNavigation.secondary)}
              </div>

              <Separator />

              {/* Settings navigation */}
              <div>
                {renderNavGroup(dashboardNavigation.settings)}
              </div>

              {/* Admin navigation - only show for admin users */}
              {session?.user?.role === 'admin' && (
                <>
                  <Separator />
                  <div>
                    {renderNavGroup(dashboardNavigation.admin, 'Admin')}
                  </div>
                </>
              )}

            </div>
          </div>

          {/* Quick actions */}
          <div className="shrink-0 space-y-3 border-t p-4">
            <div className="grid grid-cols-2 gap-2 [&>button]:w-full">
              <QuickTaskWidget />
              <ClipboardWidget
                showLabel
                onOpenFullPanel={() => {
                  onClose()
                  window.location.href = '/clipboard'
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 [&>button]:w-full">
                <ThemeSwitcher showLabel />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 shrink-0"
                onClick={handleSignOut}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}