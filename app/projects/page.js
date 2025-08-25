import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProjectDashboard } from '@/components/projects/project-dashboard';

export default async function ProjectsPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/auth/login');
  }

  return (
    <DashboardLayout 
      title="Projects"
      aria-label="Project management dashboard with hierarchical task views"
      data-tool-context="projects,management,dashboard"
    >
      <div
        role="main"
        aria-label="Project dashboard with multiple view modes"
        data-tool-action="projects.manage"
        data-tool-params="view,project,task"
      >
        <ProjectDashboard />
      </div>
    </DashboardLayout>
  );
}