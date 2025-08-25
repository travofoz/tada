import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { UserManagement } from '@/components/admin/user-management';
import { systemDb } from '@/lib/database/system';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login');
  }

  // Check if user is admin
  const user = await systemDb.users.findById(session.user.id);
  if (!user || user.role !== 'admin') {
    redirect('/dashboard');
  }

  return (
    <DashboardLayout 
      title="Admin Panel"
      aria-label="Admin system management dashboard"
      data-tool-action="admin.dashboard"
      data-tool-context="admin,users,system"
    >
      <UserManagement />
    </DashboardLayout>
  );
}