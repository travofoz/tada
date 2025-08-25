import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import InvitationAcceptPage from './invitation-accept';

export default async function InvitationPage({ params }) {
  const session = await getServerSession(authOptions);
  
  // If not logged in, redirect to login with callback
  if (!session) {
    const callbackUrl = `/invitations/${params.token}`;
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  return (
    <div
      role="main"
      aria-label="Team invitation acceptance page"
      data-tool-context="invitations,teams,acceptance"
    >
      <InvitationAcceptPage token={params.token} />
    </div>
  );
}