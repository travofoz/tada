"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Plus, 
  Hash, 
  VolumeX, 
  Volume2, 
  Users,
  Settings,
  Trash2,
  Edit
} from 'lucide-react';
import { toast } from 'sonner';

const channelTypeOptions = [
  { value: 'text', label: 'Text Channel', icon: Hash, description: 'Regular chat channel' },
  { value: 'announcement', label: 'Announcement', icon: VolumeX, description: 'Admin-only posting' },
  { value: 'voice', label: 'Voice Channel', icon: Volume2, description: 'Voice chat support' },
  { value: 'private', label: 'Private', icon: Users, description: 'Invite-only channel' }
];

export function ChannelManagement({ teamSlug, channels = [], onChannelCreated, userRole }) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'text'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canManageChannels = userRole && ['owner', 'admin'].includes(userRole);

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/teams/${teamSlug}/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        onChannelCreated?.(result.channel);
        setFormData({ name: '', description: '', type: 'text' });
        setIsCreateDialogOpen(false);
      } else {
        const error = await response.json();
        toast.error(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error creating channel:', error);
      toast.error('Failed to create channel');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditChannel = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || isSubmitting || !editingChannel) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/channels/${editingChannel.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          type: formData.type
        })
      });

      if (response.ok) {
        const result = await response.json();
        onChannelCreated?.(result.channel); // Trigger refresh
        setIsEditDialogOpen(false);
        setEditingChannel(null);
      } else {
        const error = await response.json();
        toast.error(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error updating channel:', error);
      toast.error('Failed to update channel');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteChannel = async (channelId) => {
    if (!confirm('Are you sure you want to delete this channel? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/channels/${channelId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        onChannelCreated?.(); // Trigger refresh
      } else {
        const error = await response.json();
        toast.error(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting channel:', error);
      toast.error('Failed to delete channel');
    }
  };

  const openEditDialog = (channel) => {
    setEditingChannel(channel);
    setFormData({
      name: channel.name,
      description: channel.description || '',
      type: channel.type
    });
    setIsEditDialogOpen(true);
  };

  const getChannelIcon = (type) => {
    const option = channelTypeOptions.find(opt => opt.value === type);
    return option ? option.icon : Hash;
  };

  return (
    <div className="space-y-6">
      {/* Channel Creation */}
      {canManageChannels && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Channel Management</h3>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Channel
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Channel</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateChannel} className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Channel Name</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. general, announcements"
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Will be converted to lowercase with dashes
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium">Description (optional)</label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="What is this channel about?"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Channel Type</label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {channelTypeOptions.map(option => {
                        const Icon = option.icon;
                        return (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4" />
                              <div>
                                <div className="font-medium">{option.label}</div>
                                <div className="text-xs text-muted-foreground">
                                  {option.description}
                                </div>
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <DialogFooter>
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating...' : 'Create Channel'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Channels List */}
      <div className="space-y-4">
        <h4 className="font-medium">Channels ({channels.length})</h4>
        <div className="grid gap-3">
          {channels.map(channel => {
            const Icon = getChannelIcon(channel.type);
            return (
              <Card key={channel.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground sm:mt-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">#{channel.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {channel.type}
                          </Badge>
                        </div>
                        {channel.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {channel.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:gap-4">
                          <span>Created {new Date(channel.created_at).toLocaleDateString()}</span>
                          {channel.last_message_at && (
                            <span>Last message {new Date(channel.last_message_at).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {canManageChannels && (
                      <div className="flex items-center gap-2">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => openEditDialog(channel)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleDeleteChannel(channel.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {channels.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Hash className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h4 className="font-medium mb-2">No channels yet</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Channels help organize conversations by topic or team.
                </p>
                {canManageChannels && (
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Channel
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Edit Channel Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Channel</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditChannel} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Channel Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. general, announcements"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Description (optional)</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What is this channel about?"
                rows={3}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Channel Type</label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {channelTypeOptions.map(option => {
                    const Icon = option.icon;
                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          <div>
                            <div className="font-medium">{option.label}</div>
                            <div className="text-xs text-muted-foreground">
                              {option.description}
                            </div>
                          </div>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Channel'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}