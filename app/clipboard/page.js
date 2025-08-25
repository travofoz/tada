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
    <DashboardLayout 
      title="Cloud Clipboard"
      aria-label="Cloud clipboard for managing reusable text snippets and code"
      data-tool-context="clipboard,storage,snippets"
    >
      <div
        role="main"
        aria-label="Cloud clipboard management interface"
        data-tool-action="clipboard.manage"
        data-tool-params="content,tags,type"
      >
        <ClipboardPanel />
      </div>
    </DashboardLayout>
  )
}