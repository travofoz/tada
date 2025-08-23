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
    <DashboardLayout title="Time Tracking">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Time Tracking</h1>
            <p className="text-muted-foreground">
              Track your time and manage productivity across projects
            </p>
          </div>
        </div>

        <TimeTracker userId={session.user.id} />
      </div>
    </DashboardLayout>
  )
}