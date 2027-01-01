"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChatInterface } from '@/components/chat/chat-interface';
import { ChannelManagement } from '@/components/chat/channel-management';
import { 
  Users, 
  MessageSquare, 
  Settings, 
  Plus,
  Hash,
  Crown,
  Shield,
  User
} from 'lucide-react';

export function TeamsOverview() {
  const [teams, setTeams] = useState([]);
  const [activeTeam, setActiveTeam] = useState(null);
  const [activeView, setActiveView] = useState('chat'); // 'chat', 'channels', 'settings'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await fetch('/api/teams');
      if (response.ok) {
        const data = await response.json();
        const teamsWithStats = (data.teams || []).map(team => ({
          ...team,
          member_count: team.member_count || 0,
          channel_count: team.channel_count || 0
        }));
        setTeams(teamsWithStats);
        if (data.teams?.length > 0 && !activeTeam) {
          setActiveTeam(data.teams[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'owner': return Crown;
      case 'admin': return Shield;
      default: return User;
    }
  };

  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case 'owner': return 'default';
      case 'admin': return 'secondary';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div>Loading teams...</div>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
        <h2 className="text-xl font-semibold mb-2">No teams yet</h2>
        <p className="text-muted-foreground mb-6">
          Create or join a team to start collaborating with others.
        </p>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Team
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <h2 className="text-2xl font-bold">Teams</h2>
          {activeTeam && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">•</span>
              <span className="font-medium">{activeTeam.name}</span>
              <Badge variant={getRoleBadgeVariant(activeTeam.role)}>
                {activeTeam.role}
              </Badge>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Join Team
          </Button>
          <Button size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Create Team
          </Button>
        </div>
      </div>

      {/* Team Navigation */}
      {teams.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {teams.map(team => {
            const RoleIcon = getRoleIcon(team.role);
            return (
              <Button
                key={team.id}
                variant={activeTeam?.id === team.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTeam(team)}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap"
              >
                <RoleIcon className="w-4 h-4" />
                {team.name}
              </Button>
            );
          })}
        </div>
      )}

      {activeTeam && (
        <>
          {/* View Selector */}
          <div className="flex items-center gap-2 overflow-x-auto border-b">
            <Button
              variant={activeView === 'chat' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('chat')}
              className="flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              Chat
            </Button>
            <Button
              variant={activeView === 'channels' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('channels')}
              className="flex items-center gap-2"
            >
              <Hash className="w-4 h-4" />
              Channels
            </Button>
            {['owner', 'admin'].includes(activeTeam.role) && (
              <Button
                variant={activeView === 'settings' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveView('settings')}
                className="flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                Settings
              </Button>
            )}
          </div>

          {/* Content Area */}
          <div className="mt-6">
            {activeView === 'chat' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Team Chat
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ChatInterface teamSlug={activeTeam.slug} />
                </CardContent>
              </Card>
            )}

            {activeView === 'channels' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Hash className="w-5 h-5" />
                    Channel Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ChannelManagement 
                    teamSlug={activeTeam.slug}
                    userRole={activeTeam.role}
                    onChannelCreated={() => {
                      // Refresh chat interface when channels change
                      window.dispatchEvent(new CustomEvent('channels-updated'));
                    }}
                  />
                </CardContent>
              </Card>
            )}

            {activeView === 'settings' && ['owner', 'admin'].includes(activeTeam.role) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Team Settings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Team Information</h3>
                      <div className="grid gap-4">
                        <div>
                          <label className="text-sm font-medium">Team Name</label>
                          <div className="mt-1 font-mono text-sm bg-muted p-2 rounded">
                            {activeTeam.name}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Team Slug</label>
                          <div className="mt-1 font-mono text-sm bg-muted p-2 rounded">
                            {activeTeam.slug}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Your Role</label>
                          <div className="mt-1">
                            <Badge variant={getRoleBadgeVariant(activeTeam.role)}>
                              {activeTeam.role}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-medium mb-4">Team Stats</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 border rounded">
                          <div className="text-2xl font-bold">{activeTeam.member_count || 0}</div>
                          <div className="text-sm text-muted-foreground">Members</div>
                        </div>
                        <div className="text-center p-4 border rounded">
                          <div className="text-2xl font-bold">{activeTeam.channel_count || 0}</div>
                          <div className="text-sm text-muted-foreground">Channels</div>
                        </div>
                      </div>
                    </div>

                    {activeTeam.role === 'owner' && (
                      <div className="border-t pt-6">
                        <h3 className="text-lg font-medium mb-4 text-destructive">Danger Zone</h3>
                        <div className="space-y-3">
                          <Button variant="destructive" size="sm">
                            Delete Team
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            This action cannot be undone. This will permanently delete the team and all its data.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}