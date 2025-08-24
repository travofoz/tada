import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AdminDashboard } from '@/components/admin/admin-dashboard'

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  // Check if user is admin (you might want to implement proper role checking)
  if (session.user.email !== 'admin@meatspace.lol') {
    redirect('/dashboard')
  }

  return <AdminDashboard />
}