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
  Calendar,
  Brain,
  Lightbulb,
  Timer,
  Users
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, ComposedChart, Bar } from 'recharts';

export function PredictiveInsights({ projectId }) {
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    calculatePredictions();
  }, [projectId]);

  const calculatePredictions = async () => {
    try {
      // Fetch project analytics data
      const analyticsResponse = await fetch(`/api/projects/${projectId}/analytics`);
      const analytics = await analyticsResponse.json();
      
      // Generate predictions based on historical data
      const predictiveData = generatePredictions(analytics);
      setPredictions(predictiveData);
    } catch (error) {
      console.error('Failed to generate predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  const generatePredictions = (analytics) => {
    const { insights, burndown } = analytics;
    
    // Calculate completion prediction
    const completionRate = insights.completionRate / 100;
    const velocity = insights.velocity;
    const remainingTasks = insights.totalTasks - insights.completedTasks;
    
    // Predict completion date
    const weeksToComplete = remainingTasks / Math.max(velocity, 0.5);
    const predictedCompletionDate = new Date();
    predictedCompletionDate.setDate(predictedCompletionDate.getDate() + (weeksToComplete * 7));
    
    // Generate future burndown projection
    const futureWeeks = Math.ceil(weeksToComplete) + 2;
    const projectedBurndown = [];
    
    // Add historical data
    burndown.forEach(week => {
      projectedBurndown.push({
        week: week.week,
        actual: week.actual,
        planned: week.planned,
        projected: null,
        confidence: 'high'
      });
    });
    
    // Add future projections
    let remainingWork = insights.remainingHours;
    for (let i = 1; i <= futureWeeks; i++) {
      const weeklyBurn = Math.max(velocity * (insights.averageTaskSize || 3), 5);
      remainingWork = Math.max(0, remainingWork - weeklyBurn);
      
      projectedBurndown.push({
        week: burndown.length + i,
        actual: null,
        planned: null,
        projected: remainingWork,
        confidence: i <= 2 ? 'high' : i <= 4 ? 'medium' : 'low'
      });
    }
    
    // Risk factors analysis
    const riskFactors = [];
    
    if (insights.blockedTasks > 0) {
      riskFactors.push({
        type: 'blocker',
        severity: 'high',
        message: `${insights.blockedTasks} blocked tasks may delay completion`,
        impact: insights.blockedTasks * 2, // 2 days per blocked task
        icon: AlertTriangle
      });
    }
    
    if (velocity < 2) {
      riskFactors.push({
        type: 'velocity',
        severity: velocity < 1 ? 'high' : 'medium',
        message: 'Low velocity may extend timeline',
        impact: Math.round((2 - velocity) * 7), // Extra days needed
        icon: TrendingDown
      });
    }
    
    if (insights.efficiency < 70) {
      riskFactors.push({
        type: 'efficiency',
        severity: 'medium',
        message: 'Poor estimation accuracy detected',
        impact: Math.round((100 - insights.efficiency) * 0.1 * weeksToComplete), // Additional days
        icon: Target
      });
    }
    
    // Optimization recommendations
    const recommendations = [];
    
    if (insights.inProgressTasks > 5) {
      recommendations.push({
        type: 'focus',
        priority: 'high',
        title: 'Reduce Work in Progress',
        description: `You have ${insights.inProgressTasks} tasks in progress. Focus on completing tasks before starting new ones.`,
        expectedImpact: '+15% velocity',
        icon: Target
      });
    }
    
    if (insights.priorityStats.urgent === 0 && insights.priorityStats.high < insights.totalTasks * 0.3) {
      recommendations.push({
        type: 'prioritization',
        priority: 'medium',
        title: 'Improve Task Prioritization',
        description: 'Consider reviewing task priorities to ensure critical work is identified.',
        expectedImpact: '+10% efficiency',
        icon: Zap
      });
    }
    
    if (velocity > 0) {
      const optimalVelocity = Math.min(velocity * 1.2, 8); // 20% improvement cap
      recommendations.push({
        type: 'velocity',
        priority: 'low',
        title: 'Velocity Optimization',
        description: `Based on current trends, you could potentially achieve ${optimalVelocity.toFixed(1)} tasks per week.`,
        expectedImpact: `${Math.round(((optimalVelocity - velocity) / velocity) * 100)}% faster completion`,
        icon: TrendingUp
      });
    }
    
    // Resource allocation suggestions
    const resourceSuggestions = [];
    
    if (insights.timeDistribution.development > insights.totalEstimatedHours * 0.6) {
      resourceSuggestions.push({
        area: 'development',
        suggestion: 'Consider adding development resources or breaking down large development tasks',
        allocation: Math.round((insights.timeDistribution.development / insights.totalEstimatedHours) * 100)
      });
    }
    
    if (insights.timeDistribution.testing < insights.totalEstimatedHours * 0.15) {
      resourceSuggestions.push({
        area: 'testing',
        suggestion: 'Allocate more time for testing to prevent quality issues',
        allocation: Math.round((insights.timeDistribution.testing / insights.totalEstimatedHours) * 100)
      });
    }

    return {
      completion: {
        predictedDate: predictedCompletionDate,
        weeksRemaining: Math.ceil(weeksToComplete),
        confidence: weeksToComplete < 4 ? 'high' : weeksToComplete < 8 ? 'medium' : 'low',
        daysRemaining: Math.ceil(weeksToComplete * 7)
      },
      burndown: projectedBurndown,
      risks: riskFactors,
      recommendations: recommendations,
      resourceAllocation: resourceSuggestions,
      trends: {
        velocityTrend: velocity > 2 ? 'improving' : velocity > 1 ? 'stable' : 'declining',
        qualityTrend: insights.efficiency > 80 ? 'excellent' : insights.efficiency > 60 ? 'good' : 'needs_attention',
        scopeTrend: insights.totalTasks > 20 ? 'large' : insights.totalTasks > 10 ? 'medium' : 'small'
      }
    };
  };

  if (loading) {
    return (
      <div className="grid gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse">
              <div className="h-4 bg-muted rounded w-1/4 mb-4"></div>
              <div className="h-32 bg-muted rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!predictions) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Brain className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-muted-foreground">Unable to generate predictions</p>
        </CardContent>
      </Card>
    );
  }

  const getConfidenceColor = (confidence) => {
    switch (confidence) {
      case 'high': return 'text-primary';
      case 'medium': return 'text-accent';
      case 'low': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'border-destructive bg-destructive/10 text-destructive';
      case 'medium': return 'border-accent bg-accent/10 text-accent';
      case 'low': return 'border-muted bg-muted/10 text-muted-foreground';
      default: return 'border-border bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5" />
        <h2 className="text-2xl font-bold">Predictive Insights</h2>
        <Badge variant="outline">AI-Powered</Badge>
      </div>

      {/* Completion Prediction */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Predicted Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {predictions.completion.predictedDate.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric',
                year: 'numeric'
              })}
            </div>
            <p className="text-sm text-muted-foreground">
              {predictions.completion.daysRemaining} days remaining
            </p>
            <Badge variant="outline" className={`mt-2 ${getConfidenceColor(predictions.completion.confidence)}`}>
              {predictions.completion.confidence} confidence
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Velocity Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold capitalize">
              {predictions.trends.velocityTrend}
            </div>
            <p className="text-sm text-muted-foreground">
              Project momentum
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Quality Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold capitalize">
              {predictions.trends.qualityTrend.replace('_', ' ')}
            </div>
            <p className="text-sm text-muted-foreground">
              Work quality indicator
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Projected Burndown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Burndown Projection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={predictions.burndown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'oklch(var(--background))',
                    border: '1px solid oklch(var(--border))',
                    borderRadius: '8px',
                    color: 'oklch(var(--foreground))'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="planned" 
                  fill="oklch(var(--primary) / 0.2)" 
                  stroke="oklch(var(--primary))"
                  strokeDasharray="5 5"
                />
                <Area 
                  type="monotone" 
                  dataKey="projected" 
                  fill="oklch(var(--accent) / 0.3)" 
                  stroke="oklch(var(--accent))"
                  strokeDasharray="3 3"
                />
                <Line 
                  type="monotone" 
                  dataKey="actual" 
                  stroke="oklch(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: 'oklch(var(--primary))', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Risk Factors */}
      {predictions.risks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Risk Factors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {predictions.risks.map((risk, index) => {
                const Icon = risk.icon;
                return (
                  <div key={index} className={`p-3 rounded-lg border ${getSeverityColor(risk.severity)}`}>
                    <div className="flex items-start gap-3">
                      <Icon className="h-5 w-5 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium">{risk.message}</p>
                        <p className="text-sm opacity-80 mt-1">
                          Potential impact: +{risk.impact} days
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {risk.severity}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            AI Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {predictions.recommendations.map((rec, index) => {
              const Icon = rec.icon;
              const priorityColor = rec.priority === 'high' ? 'border-destructive text-destructive' :
                                  rec.priority === 'medium' ? 'border-accent text-accent' :
                                  'border-muted text-muted-foreground';
              
              return (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 mt-0.5 text-primary" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-medium">{rec.title}</h4>
                        <Badge variant="outline" className={`text-xs ${priorityColor}`}>
                          {rec.priority}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{rec.description}</p>
                      <div className="flex items-center gap-2 text-sm">
                        <TrendingUp className="h-3 w-3 text-primary" />
                        <span className="text-primary font-medium">Expected: {rec.expectedImpact}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}