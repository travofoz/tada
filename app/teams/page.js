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
    <DashboardLayout title="Teams">
      <TeamsOverview />
    </DashboardLayout>
  );
}