import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { ClipboardPanel } from '@/components/clipboard/clipboard-panel'

export default async function ClipboardPage() {
  const session = await getServerSession(authOptions)

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login')
  }

  return (
    <DashboardLayout title="Cloud Clipboard">
      <ClipboardPanel />
    </DashboardLayout>
  )
}