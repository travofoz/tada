"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  Mail,
  Crown,
  Shield,
  Eye
} from 'lucide-react';

const roleIcons = {
  owner: Crown,
  admin: Shield, 
  member: Users,
  viewer: Eye
};

const roleColors = {
  owner: 'bg-yellow-500',
  admin: 'bg-red-500',
  member: 'bg-blue-500', 
  viewer: 'bg-gray-500'
};

export default function InvitationAcceptPage({ token }) {
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    fetchInvitation();
  }, [token]);

  const fetchInvitation = async () => {
    try {
      const response = await fetch(`/api/invitations/${token}`);
      if (response.ok) {
        const data = await response.json();
        setInvitation(data.invitation);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Invitation not found');
      }
    } catch (err) {
      setError('Failed to load invitation');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/invitations/${token}`, {
        method: 'POST'
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/teams/${data.teamSlug}?welcome=true`);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to accept invitation');
      }
    } catch (err) {
      setError('Failed to accept invitation');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/invitations/${token}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        router.push('/dashboard?message=invitation_rejected');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to reject invitation');
      }
    } catch (err) {
      setError('Failed to reject invitation');
    } finally {
      setProcessing(false);
    }
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'T';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long', 
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Clock className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <UserX className="w-5 h-5" />
              Invalid Invitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              {error || 'This invitation link is invalid or has expired.'}
            </p>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const RoleIcon = roleIcons[invitation.role] || Users;
  const roleColor = roleColors[invitation.role] || 'bg-blue-500';

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4"
      role="application"
      aria-label="Team invitation acceptance interface"
      data-tool-context="invitation,team,acceptance"
    >
      <Card className="max-w-lg w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="text-lg">
                {getInitials(invitation.team_name)}
              </AvatarFallback>
            </Avatar>
          </div>
          <CardTitle className="flex items-center justify-center gap-2">
            <Users className="w-5 h-5" />
            Team Invitation
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">
              {invitation.team_name}
            </h2>
            {invitation.team_description && (
              <p className="text-muted-foreground text-sm">
                {invitation.team_description}
              </p>
            )}
          </div>

          <div 
            className="bg-muted p-4 rounded-lg space-y-3"
            role="region"
            aria-label="Invitation details"
            data-tool-context="invitation,details"
          >
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4" />
              <span>Invited:</span>
              <strong>{invitation.email}</strong>
            </div>
            
            <div className="flex items-center gap-2 text-sm">
              <RoleIcon className="w-4 h-4" />
              <span>Role:</span>
              <Badge className={`${roleColor} text-white`}>
                {invitation.role}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4" />
              <span>Invited by:</span>
              <strong>{invitation.invited_by_name}</strong>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>Sent {formatDate(invitation.created_at)}</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={handleAccept} 
              disabled={processing}
              className="w-full"
              aria-label="Accept team invitation"
              aria-describedby="Join the team and gain access to their projects and resources"
              data-tool-action="invitation.accept"
              data-tool-params="token"
            >
              {processing ? (
                <Clock className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4 mr-2" />
              )}
              Accept Invitation
            </Button>
            
            <Button 
              onClick={handleReject}
              disabled={processing}
              variant="outline" 
              className="w-full"
              aria-label="Decline team invitation"
              aria-describedby="Reject the team invitation and return to dashboard"
              data-tool-action="invitation.decline"
              data-tool-params="token"
            >
              <UserX className="w-4 h-4 mr-2" />
              Decline
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            By accepting, you agree to join this team and follow their guidelines.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}