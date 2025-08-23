"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

const availableEvents = [
  { id: 'todo.created', name: 'Task Created', description: 'When a new task is created' },
  { id: 'todo.updated', name: 'Task Updated', description: 'When a task is modified' },
  { id: 'todo.completed', name: 'Task Completed', description: 'When a task is marked complete' },
  { id: 'todo.deleted', name: 'Task Deleted', description: 'When a task is deleted' },
  { id: 'project.created', name: 'Project Created', description: 'When a new project is created' },
  { id: 'project.updated', name: 'Project Updated', description: 'When a project is modified' },
  { id: 'team.member_joined', name: 'Team Member Joined', description: 'When someone joins a team' },
  { id: 'timer.started', name: 'Timer Started', description: 'When a timer is started' },
  { id: 'timer.stopped', name: 'Timer Stopped', description: 'When a timer is stopped' }
];

export function WebhookForm({ webhook = null, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    name: webhook?.name || '',
    url: webhook?.url || '',
    events: webhook?.events || [],
    generateSecret: true
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleEventToggle = (eventId, checked) => {
    setFormData(prev => ({
      ...prev,
      events: checked 
        ? [...prev.events, eventId]
        : prev.events.filter(e => e !== eventId)
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{webhook ? 'Edit Webhook' : 'Add New Webhook'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Webhook Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="My Webhook"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Endpoint URL *</Label>
            <Input
              id="url"
              type="url"
              value={formData.url}
              onChange={(e) => handleChange('url', e.target.value)}
              placeholder="https://api.example.com/webhooks"
              required
            />
            <p className="text-xs text-muted-foreground">
              HTTPS URLs are recommended for security
            </p>
          </div>

          <div className="space-y-4">
            <Label>Events to Subscribe *</Label>
            <p className="text-sm text-muted-foreground">
              Select which events should trigger this webhook
            </p>
            
            <div className="grid gap-3 max-h-64 overflow-y-auto">
              {availableEvents.map(event => (
                <div key={event.id} className="flex items-start space-x-3 p-3 border rounded">
                  <Checkbox
                    checked={formData.events.includes(event.id)}
                    onCheckedChange={(checked) => handleEventToggle(event.id, checked)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{event.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {event.id}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {event.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {formData.events.length === 0 && (
              <p className="text-sm text-red-500">
                Please select at least one event to subscribe to
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              checked={formData.generateSecret}
              onCheckedChange={(checked) => handleChange('generateSecret', checked)}
            />
            <Label className="text-sm">
              Generate webhook secret for signature verification
            </Label>
          </div>

          <div className="flex gap-2">
            <Button 
              type="submit" 
              disabled={formData.events.length === 0}
            >
              {webhook ? 'Update Webhook' : 'Create Webhook'}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}