import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { TaskTree } from '@/components/tasks/task-tree';

export default async function TasksPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  return (
    <DashboardLayout 
      title="Tasks"
      aria-label="Hierarchical task tree view across all projects"
      data-tool-context="tasks,tree,overview"
    >
      <div
        role="main"
        aria-label="Hierarchical task tree interface"
        data-tool-action="tasks.viewTree"
        data-tool-params="expand,filter,sort"
      >
        <TaskTree />
      </div>
    </DashboardLayout>
  );
}