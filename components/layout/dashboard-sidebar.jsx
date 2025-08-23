'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { dashboardNavigation } from '@/lib/config/dashboard-navigation'
import { cn } from '@/lib/utils'

export function DashboardSidebar({ className, collapsed = false, onToggle }) {
  const { data: session } = useSession()
  const pathname = usePathname()

  const renderNavGroup = (items, title) => (
    <div className="space-y-1">
      {title && !collapsed && (
        <div className="px-3 py-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {title}
          </h2>
        </div>
      )}
      {items.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.url
        
        return (
          <Link key={item.url} href={item.url}>
            <div
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent hover:text-accent-foreground",
                isActive && "bg-accent text-accent-foreground font-medium",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? item.title : undefined}
            >
              <Icon className="h-4 w-4" />
              {!collapsed && (
                <>
                  <span className="flex-1">{item.title}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="text-xs">
                      {item.badge}
                    </Badge>
                  )}
                </>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )

  return (
    <div className={cn(collapsed ? "w-16" : "w-64", className)}>
      <div className="space-y-4 py-4">
        {/* Brand header */}
        <div className="px-3 py-2 flex items-center justify-between">
          <Link href="/dashboard" className={cn("flex items-center gap-2", collapsed && "justify-center")}>
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-bold">
              T
            </div>
            {!collapsed && <span className="text-lg font-semibold">tada</span>}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggle}
              className="h-8 w-8"
              title="Collapse sidebar (Ctrl/Cmd + B)"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>
        
        {/* Collapsed toggle button */}
        {collapsed && (
          <div className="px-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggle}
              className="h-8 w-8 w-full"
              title="Expand sidebar (Ctrl/Cmd + B)"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
        
        {/* Main navigation */}
        <div className="px-3">
          {renderNavGroup(dashboardNavigation.main)}
        </div>

        <Separator />

        {/* Secondary navigation */}
        <div className="px-3">
          {renderNavGroup(dashboardNavigation.secondary)}
        </div>

        <Separator />

        {/* Settings navigation */}
        <div className="px-3">
          {renderNavGroup(dashboardNavigation.settings)}
        </div>

        {/* Admin navigation - only show for admin users */}
        {session?.user?.role === 'admin' && (
          <>
            <Separator />
            <div className="px-3">
              {renderNavGroup(dashboardNavigation.admin, 'Admin')}
            </div>
          </>
        )}

      </div>

    </div>
  )
}