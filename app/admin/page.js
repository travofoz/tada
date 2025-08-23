import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { UserManagement } from '@/components/admin/user-management';
import { userDb } from '@/lib/database/db';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login');
  }

  // Check if user is admin
  const user = userDb.findById(session.user.id);
  if (!user || user.role !== 'admin') {
    redirect('/dashboard');
  }

  return (
    <DashboardLayout title="Admin Panel">
      <UserManagement />
    </DashboardLayout>
  );
}