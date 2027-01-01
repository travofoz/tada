'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Clock, Zap, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function TaskEstimationModal({ trigger }) {
  const [isOpen, setIsOpen] = useState(false);
  const [taskDescription, setTaskDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [estimation, setEstimation] = useState(null);
  const [error, setError] = useState(null);
  const [temperature, setTemperature] = useState(0.7);

  const estimateTask = async () => {
    if (!taskDescription.trim()) return;
    
    setLoading(true);
    setError(null);
    setEstimation(null);

    try {
      const response = await fetch('https://simple-ai.travis-522.workers.dev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'bearer tada-ai-2024'
        },
        body: JSON.stringify({
          model: '@cf/openai/gpt-oss-120b',
          messages: [
            {
              role: 'system', 
              content: 'You are a project estimation AI. Output ONLY valid JSON with no explanations, no markdown, no other text. Do not engage in conversation. Do not explain your reasoning. Provide realistic development estimates based on industry standards.'
            },
            {
              role: 'user',
              content: `Break down this project into specific tasks with SWOT analysis. Output ONLY this JSON structure:

{"projectName":"string","totalHours":{"minimum":number,"likely":number,"maximum":number},"complexity":"low|medium|high|very-high","confidence":number,"tasks":[{"id":"T001","name":"string","description":"string","hours":{"minimum":number,"likely":number,"maximum":number},"priority":"high|medium|low","type":"planning|development|testing|deployment","dependencies":[],"skills":[]}],"phases":[{"name":"string","tasks":["T001"],"totalHours":number}],"risks":[],"assumptions":[],"swot":{"strengths":["string"],"weaknesses":["string"],"opportunities":["string"],"threats":["string"]}}

Project: ${taskDescription}`
            }
          ],
          temperature: 0.7,
          max_tokens: 800
        })
      });

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'AI request failed');
      }

      // Extract response based on model type
      let text = '';
      if (result.response.output) {
        // GPT-OSS format
        const outputs = result.response.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        // Standard format
        text = result.response.response || result.response.content || '';
      }

      if (!text) {
        throw new Error('Empty response from AI');
      }
      
      // Clean any markdown artifacts
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Extract JSON object
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }
      
      let parsedEstimation;
      try {
        parsedEstimation = JSON.parse(jsonMatch[0]);
      } catch (parseError) {
        throw new Error('Invalid JSON from AI: ' + parseError.message);
      }
      
      // Validate required fields
      if (!parsedEstimation.projectName || !parsedEstimation.tasks || !Array.isArray(parsedEstimation.tasks)) {
        throw new Error('AI response missing required fields (projectName, tasks array)');
      }
      
      if (parsedEstimation.tasks.length === 0) {
        throw new Error('AI returned no tasks for this project');
      }
      
      // Validate each task has required fields
      for (let i = 0; i < parsedEstimation.tasks.length; i++) {
        const task = parsedEstimation.tasks[i];
        if (!task.name || !task.hours || typeof task.hours.likely !== 'number') {
          throw new Error(`Task ${i + 1} is missing required fields (name, hours.likely)`);
        }
      }
      
      setEstimation(parsedEstimation);
    } catch (err) {
      setError('Failed to get estimation: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getComplexityColor = (complexity) => {
    const colors = {
      'low': 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20',
      'medium': 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20', 
      'high': 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20',
      'very-high': 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
    };
    return colors[complexity] || 'bg-muted text-muted-foreground border-border';
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 8) return 'text-green-600 dark:text-green-400';
    if (confidence >= 6) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Clock className="h-4 w-4" />
            Estimate Task
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            AI Task Estimation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Input Section */}
          <div className="space-y-2">
            <Label htmlFor="task-description">
              What task would you like estimated?
            </Label>
            <div className="flex gap-3">
              <Input
                id="task-description"
                placeholder="e.g., Build user authentication with OAuth2 and JWT tokens"
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
                className="flex-1"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !loading) {
                    estimateTask();
                  }
                }}
              />
              <Button 
                onClick={estimateTask} 
                disabled={loading || !taskDescription.trim()}
                className="px-6"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Estimate
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Temperature Control */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="temperature" className="text-sm font-medium">
                AI Creativity (Temperature)
              </Label>
              <span className="text-sm text-muted-foreground font-mono">
                {temperature.toFixed(1)}
              </span>
            </div>
            <Slider
              id="temperature"
              min={0.1}
              max={1.0}
              step={0.1}
              value={[temperature]}
              onValueChange={(value) => setTemperature(value[0])}
              className="w-full"
            />
            <div className="text-xs text-muted-foreground space-y-1">
              <div className="flex justify-between">
                <span>0.1 - Conservative</span>
                <span>0.5 - Balanced</span>
                <span>1.0 - Creative</span>
              </div>
              <p>
                <strong>Low (0.1-0.3):</strong> Consistent, predictable estimates. Best for structured JSON output.
                <br />
                <strong>Medium (0.4-0.7):</strong> Good balance of accuracy and variety. Recommended default.
                <br />
                <strong>High (0.8-1.0):</strong> Creative, diverse responses but may be less structured.
              </p>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <Card className="border-destructive/50 bg-destructive/10">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  {error}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results Display */}
          {estimation && (
            <div className="space-y-4">
              {/* Project Header */}
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg text-primary">
                      {estimation.projectName}
                    </CardTitle>
                    <div className="flex gap-2">
                      <Badge className={getComplexityColor(estimation.complexity)}>
                        {estimation.complexity} complexity
                      </Badge>
                      <Badge variant="outline">
                        {estimation.tasks?.length || 0} tasks
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              {/* Project Totals */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Project Time Estimate
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <div className="text-center p-3 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                        {estimation.totalHours?.minimum || 0}h
                      </div>
                      <div className="text-sm text-green-600 dark:text-green-400">Best Case</div>
                    </div>
                    <div className="text-center p-3 bg-primary/10 rounded-lg border border-primary/20">
                      <div className="text-2xl font-bold text-primary">
                        {estimation.totalHours?.likely || 0}h
                      </div>
                      <div className="text-sm text-primary/80">Most Likely</div>
                    </div>
                    <div className="text-center p-3 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-orange-700 dark:text-orange-400">
                        {estimation.totalHours?.maximum || 0}h
                      </div>
                      <div className="text-sm text-orange-600 dark:text-orange-400">Worst Case</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-muted-foreground">Confidence Level:</span>
                    <span className={`font-semibold ${getConfidenceColor(estimation.confidence)}`}>
                      {estimation.confidence || 5}/10
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Task Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Task Breakdown ({estimation.tasks?.length || 0} tasks)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {estimation.tasks?.map((task) => (
                      <div key={task.id} className="border rounded-lg p-3 bg-card">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium">{task.name}</span>
                              <Badge 
                                variant="outline" 
                                className={task.priority === 'high' ? 'border-red-500/50 text-red-700 dark:text-red-400' : 
                                          task.priority === 'medium' ? 'border-yellow-500/50 text-yellow-700 dark:text-yellow-400' : 
                                          'border-green-500/50 text-green-700 dark:text-green-400'}
                              >
                                {task.priority}
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                {task.type}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{task.description}</p>
                          </div>
                          <div className="text-right ml-3">
                            <div className="font-semibold text-primary">
                              {task.hours?.likely || 0}h
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {task.hours?.minimum || 0}-{task.hours?.maximum || 0}h
                            </div>
                          </div>
                        </div>
                        
                        {/* Skills and Dependencies */}
                        <div className="flex flex-wrap gap-1 mt-2">
                          {task.skills?.map((skill, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {task.dependencies?.length > 0 && (
                            <Badge variant="outline" className="text-xs border-orange-500/50 text-orange-700 dark:text-orange-400">
                              Depends on: {task.dependencies.join(', ')}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Phases */}
              {estimation.phases && estimation.phases.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Project Phases</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3">
                      {estimation.phases.map((phase, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-primary/10 rounded border border-primary/20">
                          <div>
                            <span className="font-medium">{phase.name}</span>
                            <div className="text-sm text-muted-foreground">
                              Tasks: {phase.tasks?.join(', ') || 'None'}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-primary">{phase.totalHours}h</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Risks */}
                {estimation.risks && estimation.risks.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        Potential Risks
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {estimation.risks.map((risk, index) => (
                          <div key={index} className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                            <span className="text-sm">{risk}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Assumptions */}
                {estimation.assumptions && estimation.assumptions.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Key Assumptions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {estimation.assumptions.map((assumption, index) => (
                          <div key={index} className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                            <span className="text-sm">{assumption}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* SWOT Analysis */}
              {estimation.swot && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">SWOT Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Strengths */}
                      {estimation.swot.strengths && estimation.swot.strengths.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-green-600 dark:text-green-400 flex items-center gap-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            Strengths
                          </h4>
                          {estimation.swot.strengths.map((strength, index) => (
                            <div key={index} className="text-sm pl-5">{strength}</div>
                          ))}
                        </div>
                      )}
                      
                      {/* Weaknesses */}
                      {estimation.swot.weaknesses && estimation.swot.weaknesses.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-red-600 dark:text-red-400 flex items-center gap-2">
                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            Weaknesses
                          </h4>
                          {estimation.swot.weaknesses.map((weakness, index) => (
                            <div key={index} className="text-sm pl-5">{weakness}</div>
                          ))}
                        </div>
                      )}
                      
                      {/* Opportunities */}
                      {estimation.swot.opportunities && estimation.swot.opportunities.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-blue-600 dark:text-blue-400 flex items-center gap-2">
                            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                            Opportunities
                          </h4>
                          {estimation.swot.opportunities.map((opportunity, index) => (
                            <div key={index} className="text-sm pl-5">{opportunity}</div>
                          ))}
                        </div>
                      )}
                      
                      {/* Threats */}
                      {estimation.swot.threats && estimation.swot.threats.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-orange-600 dark:text-orange-400 flex items-center gap-2">
                            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                            Threats
                          </h4>
                          {estimation.swot.threats.map((threat, index) => (
                            <div key={index} className="text-sm pl-5">{threat}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button 
                  onClick={async () => {
                    if (!estimation) return;
                    
                    try {
                      // Create main project task
                      const mainTaskResponse = await fetch('/api/tasks', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                          title: estimation.projectName,
                          description: `AI-estimated project with ${estimation.tasks?.length || 0} subtasks. Total time: ${estimation.totalHours?.likely || 0}h`,
                          status: 'pending',
                          priority: estimation.complexity === 'high' || estimation.complexity === 'very-high' ? 'high' : 'medium',
                          estimatedHours: estimation.totalHours?.likely || null,
                          trackTime: true
                        })
                      });
                      
                      const mainTaskResult = await mainTaskResponse.json();
                      if (!mainTaskResponse.ok) {
                        console.error('Main task creation failed:', mainTaskResult);
                        throw new Error(mainTaskResult.error || 'Failed to create main task');
                      }
                      
                      const parentTaskId = mainTaskResult.task.id;
                      console.log('Created main task with ID:', parentTaskId);
                      
                      // Create subtasks one by one with error handling
                      let successCount = 0;
                      for (const task of estimation.tasks || []) {
                        try {
                          const subtaskResponse = await fetch('/api/tasks', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              title: task.name,
                              description: task.description || '',
                              parentId: parentTaskId,
                              status: 'pending',
                              priority: task.priority || 'medium',
                              estimatedHours: task.hours?.likely || null,
                              trackTime: true
                            })
                          });
                          
                          const subtaskResult = await subtaskResponse.json();
                          if (subtaskResponse.ok) {
                            successCount++;
                          } else {
                            console.error(`Failed to create subtask "${task.name}":`, subtaskResult);
                          }
                        } catch (subtaskError) {
                          console.error(`Error creating subtask "${task.name}":`, subtaskError);
                        }
                      }
                      
                      // Show success and close modal
                      toast.success(`Created project "${estimation.projectName}" with ${successCount} out of ${estimation.tasks?.length || 0} subtasks successfully!`);
                      setIsOpen(false);
                      setEstimation(null);
                      setTaskDescription('');
                      setTemperature(0.7);
                      
                      // Refresh the page to show new tasks
                      window.location.reload();
                      
                    } catch (error) {
                      console.error('Error creating tasks:', error);
                      toast.error('Failed to create tasks: ' + error.message);
                    }
                  }}
                  className="flex-1"
                >
                  Add to Project
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    setEstimation(null);
                    setTaskDescription('');
                    setTemperature(0.7);
                  }}
                >
                  New Estimation
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}