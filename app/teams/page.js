import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { TeamsOverview } from '@/components/teams/teams-overview';

export default async function TeamsPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/auth/login');
  }

  return (
    <DashboardLayout 
      title="Teams"
      aria-label="Team management interface with member collaboration tools"
      data-tool-context="teams,management,collaboration"
    >
      <div
        role="main"
        aria-label="Teams overview and management dashboard"
        data-tool-action="teams.manage"
        data-tool-params="team,members,invitations"
      >
        <TeamsOverview />
      </div>
    </DashboardLayout>
  );
}