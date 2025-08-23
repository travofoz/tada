import Link from 'next/link'

export function DashboardFooter() {
  const currentYear = new Date().getFullYear()
  
  return (
    <footer className="border-t bg-background py-4 px-4 md:px-6">
      <div className="flex flex-col gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-4">
          <p>© {currentYear} tada. All rights reserved.</p>
          {process.env.NODE_ENV === 'development' && (
            <span className="rounded-full bg-yellow-100 px-2 py-1 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              DEV
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/legal/terms" className="hover:text-foreground transition-colors">
            Terms
          </Link>
          <Link href="/legal/privacy" className="hover:text-foreground transition-colors">
            Privacy
          </Link>
          <Link href="/dashboard/settings" className="hover:text-foreground transition-colors">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  )
}