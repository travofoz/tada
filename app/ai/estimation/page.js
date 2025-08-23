import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { TaskEstimationPage } from '@/components/ai/task-estimation-page'

export default async function AIEstimationPage() {
  const session = await getServerSession(authOptions)

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login')
  }

  return (
    <DashboardLayout title="AI Project Estimation">
      <TaskEstimationPage />
    </DashboardLayout>
  )
}