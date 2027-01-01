"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Webhook,
  Zap,
  Code2,
  ExternalLink,
  Plus,
  Edit,
  Trash2,
  Copy,
  CheckCircle,
  XCircle,
  Clock,
  Activity,
  Globe,
  Lock,
  Sparkles,
  Database,
  MessageSquare,
  FileText,
  GitBranch
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const webhookTemplates = [
  {
    id: 'discord',
    name: 'Discord Notifications',
    description: 'Send task updates to Discord channels',
    icon: MessageSquare,
    events: ['task.created', 'task.completed', 'task.overdue'],
    template: {
      url: 'https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        content: '{{event.type}} - {{task.title}}',
        embeds: [{
          title: '{{task.title}}',
          description: '{{task.description}}',
          color: '{{#if task.completed}}5763719{{else}}15158332{{/if}}',
          fields: [
            { name: 'Status', value: '{{task.status}}', inline: true },
            { name: 'Priority', value: '{{task.priority}}', inline: true },
            { name: 'Due Date', value: '{{task.due_date}}', inline: true }
          ]
        }]
      }
    }
  },
  {
    id: 'slack',
    name: 'Slack Integration',
    description: 'Post updates to Slack channels',
    icon: MessageSquare,
    events: ['task.assigned', 'project.completed', 'team.member_added'],
    template: {
      url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        text: '{{event.type}}: {{task.title}}',
        blocks: [
          {
            type: 'section',
            text: { type: 'mrkdwn', text: '*{{task.title}}*\\n{{task.description}}' }
          },
          {
            type: 'context',
            elements: [
              { type: 'mrkdwn', text: 'Status: *{{task.status}}* | Priority: *{{task.priority}}*' }
            ]
          }
        ]
      }
    }
  },
  {
    id: 'github',
    name: 'GitHub Issues',
    description: 'Create GitHub issues from tasks',
    icon: GitBranch,
    events: ['task.created', 'bug.reported'],
    template: {
      url: 'https://api.github.com/repos/{{github.owner}}/{{github.repo}}/issues',
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'token {{github.token}}'
      },
      body: {
        title: '{{task.title}}',
        body: '{{task.description}}\\n\\nCreated from TADA task: {{task.url}}',
        labels: ['{{task.priority}}', 'from-tada'],
        assignee: '{{task.assignee.github_username}}'
      }
    }
  },
  {
    id: 'llm-processing',
    name: 'AI/LLM Processing',
    description: 'Send data to Claude, GPT, or custom AI endpoints',
    icon: Sparkles,
    events: ['task.completed', 'notes.updated', 'meeting.transcribed'],
    template: {
      url: 'https://api.anthropic.com/v1/messages',
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-api-key': '{{anthropic.api_key}}',
        'anthropic-version': '2023-06-01'
      },
      body: {
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: 'Analyze this task completion: {{task.title}}\\n\\nDescription: {{task.description}}\\n\\nGenerate insights and next steps.'
        }]
      }
    }
  },
  {
    id: 'zapier',
    name: 'Zapier Integration',
    description: 'Trigger Zapier workflows',
    icon: Zap,
    events: ['*'],
    template: {
      url: 'https://hooks.zapier.com/hooks/catch/YOUR_ZAPIER_WEBHOOK_ID/',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        event_type: '{{event.type}}',
        timestamp: '{{event.timestamp}}',
        data: '{{event.data}}'
      }
    }
  },
  {
    id: 'custom-api',
    name: 'Custom API Endpoint',
    description: 'Send data to any REST API endpoint',
    icon: Code2,
    events: ['*'],
    template: {
      url: 'https://api.example.com/webhooks/tada',
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-API-Key': '{{api.key}}'
      },
      body: {
        source: 'TADA',
        event: '{{event.type}}',
        timestamp: '{{event.timestamp}}',
        payload: '{{event.data}}'
      }
    }
  }
];

const eventTypes = [
  { value: 'task.created', label: 'Task Created', description: 'When a new task is created' },
  { value: 'task.updated', label: 'Task Updated', description: 'When a task is modified' },
  { value: 'task.completed', label: 'Task Completed', description: 'When a task is marked complete' },
  { value: 'task.assigned', label: 'Task Assigned', description: 'When a task is assigned to someone' },
  { value: 'task.overdue', label: 'Task Overdue', description: 'When a task becomes overdue' },
  { value: 'project.created', label: 'Project Created', description: 'When a new project is created' },
  { value: 'project.completed', label: 'Project Completed', description: 'When a project is finished' },
  { value: 'team.member_added', label: 'Team Member Added', description: 'When someone joins the team' },
  { value: 'message.posted', label: 'Message Posted', description: 'When a chat message is sent' },
  { value: 'file.uploaded', label: 'File Uploaded', description: 'When a file is attached' },
  { value: '*', label: 'All Events', description: 'Listen to all webhook events' }
];

export function WebhookDashboard() {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingWebhook, setEditingWebhook] = useState(null);
  const [testingWebhook, setTestingWebhook] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [webhookLogs, setWebhookLogs] = useState([]);

  useEffect(() => {
    fetchWebhooks();
    fetchWebhookLogs();
  }, []);

  const fetchWebhooks = async () => {
    try {
      const response = await fetch('/api/webhooks');
      if (response.ok) {
        const data = await response.json();
        setWebhooks(data.webhooks || []);
      }
    } catch (error) {
      console.error('Failed to fetch webhooks:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWebhookLogs = async () => {
    try {
      const response = await fetch('/api/webhooks/logs?limit=50');
      if (response.ok) {
        const data = await response.json();
        setWebhookLogs(data.logs || []);
      }
    } catch (error) {
      console.error('Failed to fetch webhook logs:', error);
    }
  };

  const createWebhookFromTemplate = (template) => {
    setSelectedTemplate(template);
    setEditingWebhook({
      name: template.name,
      url: template.template.url,
      method: template.template.method,
      headers: JSON.stringify(template.template.headers, null, 2),
      body: JSON.stringify(template.template.body, null, 2),
      events: template.events,
      active: true,
      retry_count: 3,
      timeout: 30
    });
  };

  const saveWebhook = async () => {
    try {
      const webhookData = {
        ...editingWebhook,
        headers: JSON.parse(editingWebhook.headers),
        body: JSON.parse(editingWebhook.body)
      };

      const response = await fetch('/api/webhooks', {
        method: editingWebhook.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookData)
      });

      if (response.ok) {
        toast.success('Webhook saved successfully!');
        setEditingWebhook(null);
        setSelectedTemplate(null);
        fetchWebhooks();
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to save webhook');
      }
    } catch (error) {
      console.error('Save webhook error:', error);
      toast.error('Invalid JSON in headers or body');
    }
  };

  const testWebhook = async (webhook) => {
    setTestingWebhook(webhook.id);
    try {
      const response = await fetch(`/api/webhooks/${webhook.id}/test`, {
        method: 'POST'
      });

      if (response.ok) {
        toast.success('Test webhook sent successfully!');
      } else {
        const error = await response.json();
        toast.error(error.message || 'Webhook test failed');
      }
    } catch (error) {
      console.error('Test webhook error:', error);
      toast.error('Failed to test webhook');
    } finally {
      setTestingWebhook(null);
    }
  };

  const deleteWebhook = async (webhookId) => {
    if (!confirm('Delete this webhook? This cannot be undone.')) return;

    try {
      const response = await fetch(`/api/webhooks/${webhookId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('Webhook deleted successfully');
        fetchWebhooks();
      } else {
        toast.error('Failed to delete webhook');
      }
    } catch (error) {
      console.error('Delete webhook error:', error);
      toast.error('Failed to delete webhook');
    }
  };

  const copyWebhookUrl = (webhook) => {
    navigator.clipboard.writeText(webhook.url);
    toast.success('Webhook URL copied to clipboard');
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'pending': return <Clock className="w-4 h-4 text-yellow-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div>Loading webhook dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Webhook Automation</h2>
          <p className="text-muted-foreground">
            Connect TADA to external services and APIs
          </p>
        </div>
        <Button
          onClick={() => setEditingWebhook({ events: [], active: true, retry_count: 3, timeout: 30 })}
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Webhook
        </Button>
      </div>

      <Tabs defaultValue="webhooks" className="space-y-4">
        <TabsList className="max-w-full overflow-x-auto">
          <TabsTrigger value="webhooks">Active Webhooks</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="logs">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="webhooks" className="space-y-4">
          {webhooks.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <Webhook className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-medium mb-2">No webhooks configured</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first webhook to start automating integrations
                </p>
                <Button onClick={() => setEditingWebhook({ events: [], active: true })}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Webhook
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {webhooks.map(webhook => (
                <Card key={webhook.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3 sm:items-center">
                        <div className="p-2 rounded-md bg-muted">
                          <Webhook className="w-5 h-5" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{webhook.name}</CardTitle>
                          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {webhook.active ? (
                              <Badge variant="outline" className="text-green-600">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-red-600">
                                Inactive
                              </Badge>
                            )}
                            <span>•</span>
                            <span>{webhook.events?.length || 0} events</span>
                            <span>•</span>
                            <span>Last fired {formatDistanceToNow(new Date(webhook.last_fired_at || webhook.created_at))} ago</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => testWebhook(webhook)}
                          disabled={testingWebhook === webhook.id}
                        >
                          {testingWebhook === webhook.id ? (
                            <>Testing...</>
                          ) : (
                            <>
                              <Zap className="w-4 h-4 mr-2" />
                              Test
                            </>
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => copyWebhookUrl(webhook)}>
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingWebhook(webhook)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteWebhook(webhook.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">ENDPOINT URL</Label>
                        <div className="break-all rounded bg-muted p-2 font-mono text-sm">
                          {webhook.url}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">EVENTS</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {webhook.events?.map(event => (
                            <Badge key={event} variant="secondary" className="text-xs">
                              {event}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3 sm:gap-4">
                        <div>
                          <div className="text-muted-foreground">Success Rate</div>
                          <div className="font-medium">
                            {webhook.success_count || 0} / {(webhook.success_count || 0) + (webhook.failure_count || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Avg Response Time</div>
                          <div className="font-medium">{webhook.avg_response_time || 0}ms</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Last Status</div>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(webhook.last_status)}
                            <span className="font-medium capitalize">{webhook.last_status || 'Never fired'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {webhookTemplates.map(template => {
              const Icon = template.icon;
              return (
                <Card key={template.id} className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-md bg-primary/10">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">{template.description}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">SUPPORTED EVENTS</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {template.events.slice(0, 3).map(event => (
                            <Badge key={event} variant="outline" className="text-xs">
                              {event}
                            </Badge>
                          ))}
                          {template.events.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{template.events.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button 
                        className="w-full" 
                        onClick={() => createWebhookFromTemplate(template)}
                      >
                        Use Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Webhook Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                {webhookLogs.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No webhook activity yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {webhookLogs.map(log => (
                      <div key={log.id} className="flex items-center gap-3 p-3 border rounded">
                        {getStatusIcon(log.status)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{log.webhook_name}</span>
                            <Badge variant="outline" className="text-xs">{log.event_type}</Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {log.status === 'success' 
                              ? `Delivered in ${log.response_time}ms`
                              : `Failed: ${log.error_message}`
                            }
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(log.created_at))} ago
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Webhook Editor Modal */}
      {editingWebhook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="max-h-[90dvh] w-full max-w-2xl overflow-auto">
            <CardHeader>
              <CardTitle>
                {editingWebhook.id ? 'Edit Webhook' : 'Create Webhook'}
                {selectedTemplate && (
                  <Badge variant="outline" className="ml-2">
                    {selectedTemplate.name} Template
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="webhook-name">Name</Label>
                <Input
                  id="webhook-name"
                  value={editingWebhook.name || ''}
                  onChange={(e) => setEditingWebhook({...editingWebhook, name: e.target.value})}
                  placeholder="My Webhook"
                />
              </div>

              <div>
                <Label htmlFor="webhook-url">URL</Label>
                <Input
                  id="webhook-url"
                  value={editingWebhook.url || ''}
                  onChange={(e) => setEditingWebhook({...editingWebhook, url: e.target.value})}
                  placeholder="https://api.example.com/webhooks"
                />
              </div>

              <div>
                <Label htmlFor="webhook-method">HTTP Method</Label>
                <Select 
                  value={editingWebhook.method || 'POST'} 
                  onValueChange={(value) => setEditingWebhook({...editingWebhook, method: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="webhook-events">Events</Label>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {eventTypes.map(event => (
                    <label key={event.value} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editingWebhook.events?.includes(event.value) || false}
                        onChange={(e) => {
                          const events = editingWebhook.events || [];
                          if (e.target.checked) {
                            setEditingWebhook({...editingWebhook, events: [...events, event.value]});
                          } else {
                            setEditingWebhook({...editingWebhook, events: events.filter(ev => ev !== event.value)});
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{event.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="webhook-headers">Headers (JSON)</Label>
                <textarea
                  id="webhook-headers"
                  value={editingWebhook.headers || ''}
                  onChange={(e) => setEditingWebhook({...editingWebhook, headers: e.target.value})}
                  placeholder='{"Content-Type": "application/json"}'
                  className="w-full h-20 p-2 border rounded font-mono text-sm"
                />
              </div>

              <div>
                <Label htmlFor="webhook-body">Body Template (JSON)</Label>
                <textarea
                  id="webhook-body"
                  value={editingWebhook.body || ''}
                  onChange={(e) => setEditingWebhook({...editingWebhook, body: e.target.value})}
                  placeholder='{"event": "{{event.type}}", "data": "{{event.data}}"}'
                  className="w-full h-32 p-2 border rounded font-mono text-sm"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <Label htmlFor="webhook-timeout">Timeout (seconds)</Label>
                  <Input
                    id="webhook-timeout"
                    type="number"
                    value={editingWebhook.timeout || 30}
                    onChange={(e) => setEditingWebhook({...editingWebhook, timeout: parseInt(e.target.value)})}
                    min="1"
                    max="300"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor="webhook-retry">Retry Count</Label>
                  <Input
                    id="webhook-retry"
                    type="number"
                    value={editingWebhook.retry_count || 3}
                    onChange={(e) => setEditingWebhook({...editingWebhook, retry_count: parseInt(e.target.value)})}
                    min="0"
                    max="10"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="webhook-active"
                  checked={editingWebhook.active || false}
                  onChange={(e) => setEditingWebhook({...editingWebhook, active: e.target.checked})}
                  className="rounded"
                />
                <Label htmlFor="webhook-active">Active</Label>
              </div>

              <div className="flex gap-2">
                <Button onClick={saveWebhook}>
                  {editingWebhook.id ? 'Update' : 'Create'} Webhook
                </Button>
                <Button variant="ghost" onClick={() => {
                  setEditingWebhook(null);
                  setSelectedTemplate(null);
                }}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}