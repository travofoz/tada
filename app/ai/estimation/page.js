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
    <DashboardLayout 
      title="AI Project Estimation"
      aria-label="AI-powered project estimation and task breakdown interface"
      data-tool-context="ai,estimation,projects"
    >
      <div
        role="main"
        aria-label="AI project estimation workspace"
        data-tool-action="ai.estimateProject"
        data-tool-params="description,temperature"
      >
        <TaskEstimationPage />
      </div>
    </DashboardLayout>
  )
}