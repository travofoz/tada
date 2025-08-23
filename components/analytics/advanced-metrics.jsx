"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Target, 
  AlertTriangle,
  CheckCircle2,
  Zap,
  BarChart3,
  PieChart,
  Activity,
  Calendar,
  Download,
  RefreshCw
} from 'lucide-react';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { PredictiveInsights } from './predictive-insights';

export function AdvancedMetrics({ projectId }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAdvancedAnalytics();
  }, [projectId]);

  const fetchAdvancedAnalytics = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(`/api/projects/${projectId}/analytics`);
      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Failed to fetch advanced analytics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const exportAnalytics = () => {
    if (!analytics) return;
    
    const exportData = {
      projectId,
      generatedAt: new Date().toISOString(),
      insights: analytics.insights,
      metrics: analytics.metrics.map(m => ({ 
        name: m.metric.title, 
        value: m.value, 
        change: m.change 
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-analytics-${projectId}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-muted rounded w-1/4 mb-2"></div>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-muted-foreground">Failed to load analytics data</p>
          <Button onClick={fetchAdvancedAnalytics} className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { insights } = analytics;

  // Priority distribution chart data
  const priorityData = [
    { name: 'Urgent', value: insights.priorityStats.urgent, color: 'oklch(var(--destructive))' },
    { name: 'High', value: insights.priorityStats.high, color: 'oklch(var(--primary))' },
    { name: 'Medium', value: insights.priorityStats.medium, color: 'oklch(var(--accent))' },
    { name: 'Low', value: insights.priorityStats.low, color: 'oklch(var(--muted))' }
  ].filter(item => item.value > 0);

  // Status distribution chart data
  const statusData = [
    { name: 'Completed', value: insights.completedTasks, color: 'oklch(var(--primary))' },
    { name: 'In Progress', value: insights.inProgressTasks, color: 'oklch(var(--accent))' },
    { name: 'Pending', value: insights.pendingTasks, color: 'oklch(var(--muted))' },
    { name: 'Blocked', value: insights.blockedTasks, color: 'oklch(var(--destructive))' }
  ].filter(item => item.value > 0);

  const getHealthColor = (score) => {
    if (score >= 80) return 'text-primary';
    if (score >= 60) return 'text-accent';
    return 'text-destructive';
  };

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'Low': return 'bg-primary/10 text-primary border-primary';
      case 'Medium': return 'bg-accent/10 text-accent border-accent';
      case 'High': return 'bg-destructive/10 text-destructive border-destructive';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Advanced Analytics</h2>
          <Badge variant="outline" className="flex items-center gap-1">
            <Activity className="h-3 w-3" />
            {insights.daysActive} days active
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchAdvancedAnalytics}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={exportAnalytics}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Insights Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4" />
              Project Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getHealthColor(insights.healthScore)}`}>
              {insights.healthScore}/100
            </div>
            <Progress value={insights.healthScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Risk Level
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className={getRiskColor(insights.riskLevel)}>
              {insights.riskLevel}
            </Badge>
            <p className="text-xs text-muted-foreground mt-2">
              {insights.blockedTasks} blocked tasks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Time Remaining
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.remainingHours}h</div>
            <p className="text-xs text-muted-foreground">
              {insights.completedHours}h completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Velocity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.velocity}</div>
            <p className="text-xs text-muted-foreground">tasks per week</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Priority Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Priority Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'oklch(var(--background))',
                      border: '1px solid oklch(var(--border))',
                      borderRadius: '8px',
                      color: 'oklch(var(--foreground))'
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Task Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Task Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'oklch(var(--background))',
                      border: '1px solid oklch(var(--border))',
                      borderRadius: '8px',
                      color: 'oklch(var(--foreground))'
                    }}
                  />
                  <Bar dataKey="value" fill="oklch(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Project Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <h4 className="font-medium">Completion Rate</h4>
              <div className="flex items-center gap-2">
                <Progress value={insights.completionRate} className="flex-1" />
                <span className="text-sm font-medium">{insights.completionRate}%</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {insights.completedTasks} of {insights.totalTasks} tasks completed
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Average Task Size</h4>
              <div className="text-2xl font-bold">{insights.averageTaskSize}h</div>
              <p className="text-xs text-muted-foreground">
                per task estimated
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Efficiency Score</h4>
              <div className="text-2xl font-bold text-primary">{insights.efficiency}%</div>
              <p className="text-xs text-muted-foreground">
                estimation accuracy
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Predictive Analytics Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Predictive Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PredictiveInsights projectId={projectId} />
        </CardContent>
      </Card>
    </div>
  );
}