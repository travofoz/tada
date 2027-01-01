"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { TeamForm } from './team-form';
import { Users, Plus, Settings, Crown, Shield, Eye } from 'lucide-react';
import Link from 'next/link';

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

export function TeamList() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await fetch('/api/teams');
      if (response.ok) {
        const data = await response.json();
        setTeams(data.teams || []);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (teamData) => {
    try {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teamData)
      });

      if (response.ok) {
        await fetchTeams();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating team:', error);
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (loading) {
    return <div className="p-4">Loading teams...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6" />
            Teams
          </h1>
          <p className="text-muted-foreground">
            Collaborate with your team members
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Create Team
        </Button>
      </div>

      {/* Team Form */}
      {showForm && (
        <TeamForm
          onSubmit={handleCreateTeam}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Teams Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                No teams yet. Create your first team to get started!
              </div>
            </CardContent>
          </Card>
        ) : (
          teams.map(team => {
            const RoleIcon = roleIcons[team.member_role] || Users;
            const roleColor = roleColors[team.member_role] || 'bg-gray-500';
            
            return (
              <Card key={team.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{getInitials(team.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base">
                          <Link 
                            href={`/teams/${team.slug}`}
                            className="hover:underline"
                          >
                            {team.name}
                          </Link>
                        </CardTitle>
                        <Badge className={`${roleColor} text-white text-xs`}>
                          <RoleIcon className="w-3 h-3 mr-1" />
                          {team.member_role}
                        </Badge>
                      </div>
                    </div>
                    {(team.member_role === 'owner' || team.member_role === 'admin') && (
                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/teams/${team.slug}/settings`}>
                          <Settings className="w-4 h-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent>
                  {team.description && (
                    <p className="text-sm text-muted-foreground mb-4">
                      {team.description}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>/{team.slug}</span>
                    <span>Created {new Date(team.created_at).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}