'use client'

import { useState, useEffect } from 'react'
import { DashboardHeader } from './dashboard-header'
import { DashboardSidebar } from './dashboard-sidebar'
import { MobileSidebar } from './mobile-sidebar'
import { DashboardFooter } from './dashboard-footer'

export function DashboardLayout({ 
  children, 
  title = "Dashboard",
  className = ""
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed)
  }

  // Keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault()
        toggleSidebar()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const sidebarWidth = sidebarCollapsed ? 'w-16' : 'w-64'
  const contentMargin = sidebarCollapsed ? 'md:pl-16' : 'md:pl-64'

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Desktop sidebar */}
      <aside className={`fixed left-0 top-0 z-30 hidden h-screen ${sidebarWidth} border-r bg-background md:block transition-all duration-200`}>
        <DashboardSidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </aside>

      {/* Mobile sidebar */}
      <MobileSidebar isOpen={mobileMenuOpen} onClose={closeMobileMenu} />

      {/* Main content area */}
      <div className={`${contentMargin} transition-all duration-200`}>
        <div className="flex min-h-screen flex-col">
          {/* Header */}
          <DashboardHeader 
            title={title}
            onMobileMenuToggle={toggleMobileMenu}
            showMobileMenu={mobileMenuOpen}
          />

          {/* Main content */}
          <main className={`flex-1 p-4 md:p-6 ${className} overflow-x-auto`}>
            <div className="max-w-full">
              {children}
            </div>
          </main>

          {/* Footer */}
          <DashboardFooter />
        </div>
      </div>
    </div>
  )
}