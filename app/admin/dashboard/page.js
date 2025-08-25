import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AdminDashboard } from '@/components/admin/admin-dashboard'
import { systemDb } from '@/lib/database/system'

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Check if user is admin using proper role checking
  const user = await systemDb.users.findById(session.user.id)
  if (!user || user.role !== 'admin') {
    redirect('/dashboard')
  }

  return (
    <div
      role="main"
      aria-label="Administrative dashboard with system analytics and management tools"
      data-tool-context="admin,dashboard,analytics"
    >
      <AdminDashboard />
    </div>
  )
}