import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { WebhookList } from '@/components/webhooks/webhook-list';

export default async function WebhooksPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/auth/login');
  }

  return (
    <DashboardLayout title="Webhooks">
      <WebhookList />
    </DashboardLayout>
  );
}