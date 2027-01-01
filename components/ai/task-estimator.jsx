"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Sparkles,
  Clock,
  TrendingUp,
  BarChart3,
  Calendar,
  Target,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

export function TaskEstimator({ onEstimate }) {
  const [taskDescription, setTaskDescription] = useState('');
  const [taskType, setTaskType] = useState('');
  const [complexity, setComplexity] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [estimation, setEstimation] = useState(null);
  const [similarTasks, setSimilarTasks] = useState([]);

  // AI Analysis prompt template
  const generateEstimationPrompt = () => `
    Analyze this task and provide time estimation based on software development patterns:
    
    Task: "${taskDescription}"
    Type: ${taskType}
    Complexity: ${complexity}
    
    Please analyze similar tasks and provide:
    1. Estimated hours (provide range: minimum, most likely, maximum)
    2. Key factors affecting duration
    3. Potential risks or complications
    4. Similar task patterns from history
    5. Confidence level (1-10)
    6. Breakdown of sub-tasks if complex
    
    Format response as JSON with structured data for easy parsing.
    Consider: coding time, testing time, review time, integration time, documentation time.
    Account for: learning curve, dependencies, potential blockers, code complexity.
  `;

  const analyzeTask = async () => {
    if (!taskDescription.trim()) {
      toast.error('Please describe the task');
      return;
    }

    setIsAnalyzing(true);
    try {
      // First, fetch similar tasks from history
      const historyResponse = await fetch('/api/ai/similar-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: taskDescription,
          type: taskType,
          complexity: complexity,
          limit: 5
        })
      });

      const historyData = await historyResponse.json();
      setSimilarTasks(historyData.tasks || []);

      // Then, get AI estimation
      const estimationResponse = await fetch('/api/ai/estimate-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: generateEstimationPrompt(),
          taskDescription,
          taskType,
          complexity,
          similarTasks: historyData.tasks || []
        })
      });

      const estimationData = await estimationResponse.json();
      setEstimation(estimationData.estimation);

      toast.success('AI analysis complete!');
    } catch (error) {
      console.error('Estimation error:', error);
      toast.error('Failed to analyze task');
      
      // Fallback: Use simple heuristic estimation
      const fallbackEstimation = generateFallbackEstimation();
      setEstimation(fallbackEstimation);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateFallbackEstimation = () => {
    const baseHours = {
      'bug-fix': { min: 2, likely: 4, max: 8 },
      'feature': { min: 8, likely: 16, max: 32 },
      'refactor': { min: 4, likely: 8, max: 16 },
      'testing': { min: 2, likely: 6, max: 12 },
      'documentation': { min: 1, likely: 3, max: 6 },
      'research': { min: 4, likely: 8, max: 24 },
      'integration': { min: 6, likely: 12, max: 24 }
    };

    const complexityMultiplier = {
      'low': 1,
      'medium': 1.5,
      'high': 2.5,
      'very-high': 4
    };

    const base = baseHours[taskType] || { min: 4, likely: 8, max: 16 };
    const multiplier = complexityMultiplier[complexity] || 1.5;

    return {
      hours: {
        minimum: Math.ceil(base.min * multiplier),
        mostLikely: Math.ceil(base.likely * multiplier),
        maximum: Math.ceil(base.max * multiplier)
      },
      confidence: 6,
      factors: [
        'Task complexity level: ' + complexity,
        'Task type: ' + taskType,
        'Based on historical patterns',
        'Includes buffer for testing and review'
      ],
      risks: [
        'Estimate based on limited context',
        'May require additional research time',
        'Dependencies not fully considered'
      ],
      breakdown: [
        { phase: 'Analysis & Planning', percentage: 20 },
        { phase: 'Implementation', percentage: 50 },
        { phase: 'Testing', percentage: 20 },
        { phase: 'Review & Polish', percentage: 10 }
      ]
    };
  };

  const applyEstimation = () => {
    if (estimation && onEstimate) {
      onEstimate({
        description: taskDescription,
        estimation: estimation,
        similarTasks: similarTasks
      });
      toast.success('Estimation applied to task!');
    }
  };

  const formatDuration = (hours) => {
    if (hours < 8) return `${hours}h`;
    const days = Math.ceil(hours / 8);
    return `${days}d (${hours}h)`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Task Estimator
          </CardTitle>
          <p className="text-muted-foreground">
            Describe your task and get AI-powered time estimates based on historical data
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="task-description">Task Description</Label>
            <Textarea
              id="task-description"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Describe what needs to be done... e.g., 'Implement user authentication with JWT tokens, including login/logout flows and password reset functionality'"
              className="min-h-[100px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-type">Task Type</Label>
              <select
                id="task-type"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="">Select type...</option>
                <option value="feature">New Feature</option>
                <option value="bug-fix">Bug Fix</option>
                <option value="refactor">Refactoring</option>
                <option value="testing">Testing</option>
                <option value="documentation">Documentation</option>
                <option value="research">Research</option>
                <option value="integration">Integration</option>
                <option value="optimization">Optimization</option>
                <option value="ui-ux">UI/UX Design</option>
              </select>
            </div>

            <div>
              <Label htmlFor="complexity">Complexity</Label>
              <select
                id="complexity"
                value={complexity}
                onChange={(e) => setComplexity(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="">Select complexity...</option>
                <option value="low">Low - Simple, straightforward</option>
                <option value="medium">Medium - Some challenges expected</option>
                <option value="high">High - Complex, multiple considerations</option>
                <option value="very-high">Very High - Research + complex implementation</option>
              </select>
            </div>
          </div>

          <Button 
            onClick={analyzeTask} 
            disabled={isAnalyzing || !taskDescription.trim()}
            className="w-full"
          >
            {isAnalyzing ? (
              <>
                <Zap className="w-4 h-4 mr-2 animate-spin" />
                Analyzing Task...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze & Estimate
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Estimation Results */}
      {estimation && (
        <div className="grid gap-6">
          {/* Main Estimation */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Time Estimation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="text-center p-4 border rounded">
                  <div className="text-2xl font-bold text-green-600">
                    {formatDuration(estimation.hours.minimum)}
                  </div>
                  <div className="text-sm text-muted-foreground">Best Case</div>
                </div>
                <div className="text-center p-4 border rounded bg-primary/5">
                  <div className="text-3xl font-bold text-primary">
                    {formatDuration(estimation.hours.mostLikely)}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Most Likely</div>
                </div>
                <div className="text-center p-4 border rounded">
                  <div className="text-2xl font-bold text-orange-600">
                    {formatDuration(estimation.hours.maximum)}
                  </div>
                  <div className="text-sm text-muted-foreground">Worst Case</div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Confidence: {estimation.confidence}/10
                  </span>
                </div>
                <Button onClick={applyEstimation} size="sm">
                  Apply Estimation
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>

              {/* Task Breakdown */}
              {estimation.breakdown && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Task Breakdown</h4>
                  {estimation.breakdown.map((phase, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-24 text-sm text-muted-foreground">
                        {phase.percentage}%
                      </div>
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary rounded-full h-2 transition-all"
                          style={{ width: `${phase.percentage}%` }}
                        />
                      </div>
                      <div className="text-sm">{phase.phase}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Key Factors */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-600" />
                  Key Factors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {estimation.factors.map((factor, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{factor}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-orange-600" />
                  Potential Risks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {estimation.risks.map((risk, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{risk}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Similar Tasks from History */}
          {similarTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                  Similar Tasks from History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <div className="space-y-3">
                    {similarTasks.map((task, index) => (
                      <div key={index} className="p-3 border rounded">
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-medium text-sm truncate flex-1">
                            {task.title}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {task.type}
                            </Badge>
                            <span className="text-sm font-medium">
                              {formatDuration(task.actual_hours)}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Estimated: {formatDuration(task.estimated_hours)} • 
                          Actual: {formatDuration(task.actual_hours)} • 
                          Accuracy: {Math.round((1 - Math.abs(task.estimated_hours - task.actual_hours) / task.actual_hours) * 100)}%
                        </div>
                        {task.similarity_score && (
                          <div className="mt-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                Similarity: {Math.round(task.similarity_score * 100)}%
                              </span>
                              <div className="flex-1 bg-muted rounded-full h-1">
                                <div 
                                  className="bg-purple-600 rounded-full h-1"
                                  style={{ width: `${task.similarity_score * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Quick Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            Estimation Tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">For Better Estimates:</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Be specific about requirements</li>
                <li>• Include testing and review time</li>
                <li>• Consider dependencies and blockers</li>
                <li>• Account for learning curves</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Historical Accuracy:</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Updates every completed task</li>
                <li>• Learns from your patterns</li>
                <li>• Improves over time</li>
                <li>• Considers team velocity</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}