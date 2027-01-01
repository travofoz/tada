import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { TimeTracker } from '@/components/time/time-tracker'

export default async function TimePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  return (
    <DashboardLayout 
      title="Time Tracking"
      aria-label="Time tracking dashboard for productivity management"
      data-tool-context="time,tracking,productivity"
    >
      <div 
        className="space-y-6"
        role="main"
        aria-label="Time tracking interface"
        data-tool-context="time,management"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 
              className="text-2xl font-bold sm:text-3xl"
              role="heading"
              aria-level="1"
            >
              Time Tracking
            </h1>
            <p className="text-muted-foreground">
              Track your time and manage productivity across projects
            </p>
          </div>
        </div>

        <div
          role="application"
          aria-label="Time tracking tools and timers"
          data-tool-action="time.track"
          data-tool-params="project,task,duration"
        >
          <TimeTracker userId={session.user.id} />
        </div>
      </div>
    </DashboardLayout>
  )
}