import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { ProjectTemplateWizard } from '@/components/templates/project-template-wizard'

export default async function TemplatesPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login')
  }

  const handleCreateProject = (project) => {
    // Redirect to the created project
    window.location.href = `/projects/${project.project.id}`;
  };

  return (
    <DashboardLayout title="Project Templates">
      <ProjectTemplateWizard onCreateProject={handleCreateProject} />
    </DashboardLayout>
  )
}