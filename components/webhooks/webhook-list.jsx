"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WebhookForm } from './webhook-form';
import { 
  Webhook, 
  Plus, 
  ExternalLink, 
  Settings, 
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';

const statusColors = {
  active: 'bg-green-500',
  inactive: 'bg-gray-500',
  failed: 'bg-red-500'
};

const statusIcons = {
  active: CheckCircle2,
  inactive: Clock,
  failed: AlertCircle
};

export function WebhookList({ teamId = null }) {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchWebhooks();
  }, [teamId]);

  const fetchWebhooks = async () => {
    try {
      const url = teamId ? `/api/webhooks?teamId=${teamId}` : '/api/webhooks';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setWebhooks(data.webhooks || []);
      }
    } catch (error) {
      console.error('Error fetching webhooks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWebhook = async (webhookData) => {
    try {
      const response = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...webhookData, teamId })
      });

      if (response.ok) {
        await fetchWebhooks();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Error creating webhook:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return <div className="p-4">Loading webhooks...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Webhook className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
            Webhooks
          </h1>
          <p className="text-muted-foreground">
            Automate workflows with HTTP callbacks
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Add Webhook
        </Button>
      </div>

      {/* Webhook Form */}
      {showForm && (
        <WebhookForm
          onSubmit={handleCreateWebhook}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Webhooks List */}
      <div className="space-y-4">
        {webhooks.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                No webhooks configured yet. Add your first webhook to get started!
              </div>
            </CardContent>
          </Card>
        ) : (
          webhooks.map(webhook => {
            const StatusIcon = statusIcons[webhook.status];
            const statusColor = statusColors[webhook.status];
            
            return (
              <Card key={webhook.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-2">
                      <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                        {webhook.name}
                        <Badge className={`${statusColor} text-white text-xs`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {webhook.status}
                        </Badge>
                      </CardTitle>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <ExternalLink className="w-4 h-4" />
                        <code className="break-all rounded bg-muted px-2 py-1 text-xs">
                          {webhook.url}
                        </code>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost">
                      <Settings className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {/* Events */}
                  {webhook.events && webhook.events.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium mb-2">Events</h4>
                      <div className="flex flex-wrap gap-1">
                        {webhook.events.map(event => (
                          <Badge key={event} variant="outline" className="text-xs">
                            {event}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <span>Last triggered: {formatDate(webhook.last_triggered_at)}</span>
                      {webhook.failure_count > 0 && (
                        <span className="text-red-500">
                          {webhook.failure_count} failures
                        </span>
                      )}
                    </div>
                    <span>Created {formatDate(webhook.created_at)}</span>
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