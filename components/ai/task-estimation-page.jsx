'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Clock, Zap, AlertTriangle, CheckCircle, Brain, Sparkles } from 'lucide-react';

export function TaskEstimationPage() {
  const [taskDescription, setTaskDescription] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [loading, setLoading] = useState(false);
  const [estimation, setEstimation] = useState(null);
  const [error, setError] = useState(null);

  const estimateTask = async () => {
    if (!taskDescription.trim()) return;
    
    setLoading(true);
    setError(null);
    setEstimation(null);

    try {
      const tempValue = temperature;
      const clampedTemp = Math.max(0.1, Math.min(1.0, tempValue));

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
          temperature: clampedTemp,
          max_tokens: 1000
        })
      });

      const result = await response.json();
      
      console.log('🤖 AI Response Full Result:', JSON.stringify(result, null, 2));
      
      if (!result.success) {
        console.error('❌ AI Request Failed:', result);
        throw new Error(result.error || 'AI request failed');
      }

      // Extract response based on model type
      let text = '';
      if (result.response.output) {
        // GPT-OSS format
        console.log('📤 GPT-OSS Format Detected. Output:', result.response.output);
        const outputs = result.response.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
        console.log('📝 Extracted Text from GPT-OSS:', text);
      } else {
        // Standard format
        console.log('📤 Standard Format Detected. Response:', result.response);
        text = result.response.response || result.response.content || '';
        console.log('📝 Extracted Text from Standard:', text);
      }

      if (!text) {
        console.error('💥 Empty response from AI. Full result:', result);
        throw new Error('Empty response from AI');
      }

      console.log('🧹 Raw text before cleaning:', text);
      
      // Clean any markdown artifacts
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      console.log('🧹 Cleaned text:', text);
      
      // Extract JSON object
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error('🔍 No JSON found in text:', text);
        console.error('🔍 Text length:', text.length);
        console.error('🔍 First 200 chars:', text.substring(0, 200));
        throw new Error('No JSON found in AI response');
      }
      
      console.log('🎯 JSON Match found:', jsonMatch[0]);
      
      let parsedEstimation;
      try {
        parsedEstimation = JSON.parse(jsonMatch[0]);
        console.log('✅ Successfully parsed JSON:', parsedEstimation);
      } catch (parseError) {
        console.error('💥 JSON Parse Error:', parseError.message);
        console.error('💥 Failed JSON string:', jsonMatch[0]);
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

  const createProjectTasks = async () => {
    if (!estimation) return;
    
    try {
      // Create main project
      const projectResponse = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: estimation.projectName,
          description: `AI-estimated project with ${estimation.tasks?.length || 0} tasks. Total time: ${estimation.totalHours?.likely || 0}h`,
          status: 'active',
          priority: estimation.complexity === 'high' || estimation.complexity === 'very-high' ? 'high' : 'medium'
        })
      });
      
      const projectResult = await projectResponse.json();
      if (!projectResponse.ok) {
        console.error('Project creation failed:', projectResult);
        throw new Error(projectResult.error || 'Failed to create project');
      }
      
      const projectId = projectResult.project.id;
      console.log('Created project with ID:', projectId);
      
      // Create a list for the project tasks
      const listResponse = await fetch('/api/lists', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `${estimation.projectName} Tasks`,
          description: `Tasks for ${estimation.projectName} project`,
          projectId: projectId
        })
      });
      
      const listResult = await listResponse.json();
      if (!listResponse.ok) {
        console.error('List creation failed:', listResult);
        throw new Error(listResult.error || 'Failed to create list');
      }
      
      const listId = listResult.list.id;
      console.log('Created list with ID:', listId);
      
      // Create tasks for the list
      let successCount = 0;
      for (const task of estimation.tasks || []) {
        try {
          const taskResponse = await fetch('/api/tasks', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: task.name,
              description: task.description || '',
              projectId: projectId,
              status: 'pending',
              priority: task.priority || 'medium',
              estimatedHours: task.hours?.likely || null,
              trackTime: true
            })
          });
          
          const taskResult = await taskResponse.json();
          if (taskResponse.ok) {
            successCount++;
          } else {
            console.error(`Failed to create task "${task.name}":`, taskResult);
          }
        } catch (taskError) {
          console.error(`Error creating task "${task.name}":`, taskError);
        }
      }
      
      // Create SWOT analysis for the project
      if (estimation.swot) {
        try {
          const response = await fetch('/api/swot', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              projectId: projectId,
              swotData: estimation.swot,
              source: 'ai_estimation'
            })
          });
          
          if (response.ok) {
            console.log('SWOT analysis created successfully');
          } else {
            console.error('Failed to create SWOT analysis');
          }
        } catch (swotError) {
          console.error('Error creating SWOT analysis:', swotError);
        }
      }
      
      // Show success
      alert(`Created project "${estimation.projectName}" with ${successCount} out of ${estimation.tasks?.length || 0} tasks successfully!`);
      
      // Clear form
      setEstimation(null);
      setTaskDescription('');
      setTemperature(0.7);
      
      // Refresh to show new tasks (could use router.refresh() instead)
      window.location.href = '/dashboard';
      
    } catch (error) {
      console.error('Error creating tasks:', error);
      alert('Failed to create tasks: ' + error.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Brain className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI Project Estimation</h1>
            <p className="text-muted-foreground">
              Get intelligent project breakdowns with time estimates, SWOT analysis, and task planning
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Input Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Project Description
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Project Description */}
              <div className="space-y-2">
                <Label htmlFor="task-description">
                  What project would you like estimated?
                </Label>
                <Textarea
                  id="task-description"
                  placeholder="e.g., Build a modern e-commerce platform with user authentication, product catalog, shopping cart, payment processing, admin dashboard, and mobile-responsive design"
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  className="min-h-[120px] resize-y"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !loading) {
                      estimateTask();
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  💡 Pro tip: Be specific! Include technology preferences, features, and constraints.
                  <br />
                  Press Cmd+Enter (Mac) or Ctrl+Enter (PC) to submit.
                </p>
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
                  <div className="grid grid-cols-3 text-center border rounded p-2">
                    <span>0.1-0.3<br/>Conservative</span>
                    <span>0.4-0.7<br/>Balanced</span>
                    <span>0.8-1.0<br/>Creative</span>
                  </div>
                  <p>
                    <strong>Low (0.1-0.3):</strong> Consistent, predictable estimates. Best for structured output.
                    <br />
                    <strong>Medium (0.4-0.7):</strong> Good balance of accuracy and variety. Recommended.
                    <br />
                    <strong>High (0.8-1.0):</strong> Creative, diverse responses but may be less structured.
                  </p>
                </div>
              </div>

              {/* Action Button */}
              <Button 
                onClick={estimateTask} 
                disabled={loading || !taskDescription.trim()}
                className="w-full h-12 text-base"
                size="lg"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Analyzing Project...
                  </>
                ) : (
                  <>
                    <Zap className="h-5 w-5 mr-2" />
                    Generate Estimate
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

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
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {estimation ? (
            <div className="space-y-6">
              {/* Project Header */}
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl text-primary">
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

              {/* Time Estimates */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Time Estimates
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                        {estimation.totalHours?.minimum || 0}h
                      </div>
                      <div className="text-sm text-green-600 dark:text-green-400">Best Case</div>
                    </div>
                    <div className="text-center p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-primary">
                        {estimation.totalHours?.likely || 0}h
                      </div>
                      <div className="text-sm text-primary/80">Most Likely</div>
                    </div>
                    <div className="text-center p-4 bg-card rounded-lg border">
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

              {/* Quick Actions */}
              <div className="flex gap-3">
                <Button onClick={createProjectTasks} className="flex-1" size="lg">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Create Project Tasks
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    setEstimation(null);
                    setTaskDescription('');
                    setTemperature(0.7);
                  }}
                >
                  New Estimate
                </Button>
              </div>

              {/* Detailed Results - Scrollable */}
              <div className="max-h-[800px] overflow-y-auto space-y-4">
                {/* Task Breakdown */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Task Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {estimation.tasks?.map((task) => (
                        <div key={task.id} className="border rounded-lg p-3 bg-card">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium">{task.name}</span>
                                <Badge 
                                  variant="outline" 
                                  size="sm"
                                  className={task.priority === 'high' ? 'border-red-500/50 text-red-700 dark:text-red-400' : 
                                            task.priority === 'medium' ? 'border-yellow-500/50 text-yellow-700 dark:text-yellow-400' : 
                                            'border-green-500/50 text-green-700 dark:text-green-400'}
                                >
                                  {task.priority}
                                </Badge>
                                <Badge variant="secondary" size="sm">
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
                              <Badge key={idx} variant="outline" size="sm">
                                {skill}
                              </Badge>
                            ))}
                            {task.dependencies?.length > 0 && (
                              <Badge variant="outline" size="sm" className="border-orange-500/50 text-orange-700 dark:text-orange-400">
                                Depends on: {task.dependencies.join(', ')}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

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
              </div>
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Quick Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center space-y-4">
                  <Brain className="h-12 w-12 text-muted-foreground mx-auto" />
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">Ready to analyze your project</h3>
                    <p className="text-sm text-muted-foreground max-w-md">
                      Describe your project in detail and get AI-powered time estimates, 
                      task breakdowns, and strategic analysis.
                    </p>
                  </div>
                </div>
                
                <div className="border-t pt-4 space-y-2">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Model:</span>
                      <span className="font-mono text-xs">GPT-OSS-120B</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Temperature:</span>
                      <span className="font-mono text-xs">{temperature.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Max Tokens:</span>
                      <span className="font-mono text-xs">1000</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">SWOT Analysis:</span>
                      <span className="text-xs text-green-600">✓ Enabled</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}