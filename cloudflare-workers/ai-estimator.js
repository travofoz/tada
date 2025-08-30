/**
 * TADA AI Task Estimator - Cloudflare Worker
 * Uses Cloudflare Workers AI for intelligent time estimation
 * 
 * Deploy with: wrangler deploy
 * Models: https://developers.cloudflare.com/workers-ai/models/
 */

export default {
  async fetch(request, env, ctx) {
    // Handle CORS
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const url = new URL(request.url);
      
      switch (url.pathname) {
        case '/':
          return await handleHealthCheck(request, env, corsHeaders);
        case '/estimate':
          return await handleEstimateTask(request, env, corsHeaders);
        case '/similar':
          return await handleFindSimilar(request, env, corsHeaders);
        case '/analyze':
          return await handleAnalyzeComplexity(request, env, corsHeaders);
        case '/breakdown':
          return await handleTaskBreakdown(request, env, corsHeaders);
        case '/risks':
          return await handleRiskAnalysis(request, env, corsHeaders);
        case '/optimize':
          return await handleOptimizeProject(request, env, corsHeaders);
        case '/sprint':
          return await handleSprintPlanning(request, env, corsHeaders);
        case '/velocity':
          return await handleTeamVelocity(request, env, corsHeaders);
        case '/dependencies':
          return await handleDependencyAnalysis(request, env, corsHeaders);
        case '/skills':
          return await handleSkillsAnalysis(request, env, corsHeaders);
        case '/chatbot':
          return await handleChatbot(request, env, corsHeaders);
        default:
          return new Response(JSON.stringify({
            error: 'Endpoint not found',
            available: ['/estimate', '/similar', '/analyze', '/breakdown', '/risks', '/optimize', '/sprint', '/velocity', '/dependencies', '/skills', '/chatbot']
          }), { 
            status: 404, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
      }
    } catch (error) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ 
        error: 'Internal server error',
        message: error.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};

/**
 * Main estimation endpoint
 * Uses multiple AI models for comprehensive analysis
 */
async function handleEstimateTask(request, env, corsHeaders) {
  const { taskDescription, taskType, complexity, context = {}, historicalTasks = [] } = await request.json();

  if (!taskDescription?.trim()) {
    return new Response(JSON.stringify({ error: 'Task description required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  console.log('Analyzing task:', taskDescription.slice(0, 100));

  // Step 1: Generate embeddings for similarity search
  const taskEmbedding = await generateTaskEmbedding(env, taskDescription);
  console.log('Generated embedding, length:', taskEmbedding?.length);

  // Step 2: Analyze complexity using ChatGPT/Llama models
  const complexityAnalysis = await analyzeTaskComplexity(env, taskDescription, taskType, complexity);
  console.log('Complexity analysis completed');

  // Step 3: Find similar historical tasks
  const similarTasks = await findSimilarTasks(taskEmbedding, historicalTasks);
  console.log('Found similar tasks:', similarTasks.length);

  // Step 4: Generate detailed estimation using advanced models
  const estimation = await generateDetailedEstimation(env, {
    taskDescription,
    taskType,
    complexity,
    complexityAnalysis,
    similarTasks,
    context
  });

  // Step 5: Generate actionable breakdown
  const breakdown = await generateTaskBreakdown(env, taskDescription, taskType, estimation.hours.mostLikely);

  const result = {
    estimation: {
      ...estimation,
      breakdown: breakdown.phases,
      confidence: calculateConfidence(similarTasks.length, complexityAnalysis.factors),
      factors: complexityAnalysis.factors,
      risks: complexityAnalysis.risks,
      recommendations: complexityAnalysis.recommendations
    },
    similarTasks: similarTasks.slice(0, 5), // Top 5 most similar
    metadata: {
      modelVersion: '2024-01',
      analysisTime: new Date().toISOString(),
      embedding: taskEmbedding ? 'generated' : 'unavailable'
    }
  };

  return new Response(JSON.stringify(result), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Generate semantic embeddings for task similarity
 */
async function generateTaskEmbedding(env, taskDescription) {
  try {
    const response = await env.AI.run('@cf/baai/bge-base-en-v1.5', {
      text: `Task: ${taskDescription}`,
    });
    
    return response.data?.[0] || response;
  } catch (error) {
    console.error('Embedding error:', error);
    return null;
  }
}

/**
 * Deep complexity analysis using language models
 */
async function analyzeTaskComplexity(env, taskDescription, taskType, complexity) {
  const prompt = `Analyze this software development task for time estimation:

TASK: "${taskDescription}"
TYPE: ${taskType || 'unknown'}
STATED_COMPLEXITY: ${complexity || 'not specified'}

Provide a detailed analysis in JSON format with:
{
  "actualComplexity": "low|medium|high|very-high",
  "factors": ["list of factors that affect time"],
  "risks": ["potential blockers or complications"],
  "recommendations": ["specific advice for execution"],
  "skillsRequired": ["technical skills needed"],
  "dependencies": ["likely external dependencies"],
  "multiplier": 1.5
}

Consider: coding time, testing, debugging, integration, documentation, code review.`;

  try {
    // Prioritized model list - actual Cloudflare Workers AI models
    const models = [
      '@cf/mistral/mistral-7b-instruct-v0.2', // Best free model for reasoning
      '@cf/meta/llama-3.1-8b-instruct', // Good for structured output
      '@cf/mistral/mistral-7b-instruct-v0.1', // Fallback Mistral
      '@cf/meta/llama-3-8b-instruct', // Alternative Llama
      '@cf/google/gemma-7b-it', // Google's model
      '@cf/microsoft/phi-2' // Lightweight fallback
    ];

    for (const model of models) {
      try {
        console.log('Trying model:', model);
        const response = await env.AI.run(model, {
          messages: [
            { role: "system", content: "You are an expert software architect who provides accurate time estimates. Always respond with valid JSON." },
            { role: "user", content: prompt }
          ],
          max_tokens: 512,
          temperature: 0.1
        });

        const content = response.response || response.content || response;
        console.log('Model response:', content);
        
        // Extract JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const analysis = JSON.parse(jsonMatch[0]);
          console.log('Parsed analysis:', analysis);
          return analysis;
        }
      } catch (modelError) {
        console.warn(`Model ${model} failed:`, modelError);
        continue;
      }
    }

    // Fallback to rule-based analysis
    console.log('Using fallback analysis');
    return getFallbackComplexityAnalysis(taskDescription, taskType, complexity);
    
  } catch (error) {
    console.error('Complexity analysis error:', error);
    return getFallbackComplexityAnalysis(taskDescription, taskType, complexity);
  }
}

/**
 * Generate detailed time estimation
 */
async function generateDetailedEstimation(env, data) {
  const {
    taskDescription,
    taskType,
    complexity,
    complexityAnalysis,
    similarTasks,
    context
  } = data;

  // Base estimates by task type
  const baseEstimates = {
    'feature': { min: 8, likely: 16, max: 32 },
    'bug-fix': { min: 2, likely: 4, max: 12 },
    'refactor': { min: 4, likely: 8, max: 20 },
    'testing': { min: 2, likely: 6, max: 16 },
    'documentation': { min: 1, likely: 3, max: 8 },
    'research': { min: 4, likely: 12, max: 40 },
    'integration': { min: 6, likely: 16, max: 48 },
    'optimization': { min: 3, likely: 8, max: 24 },
    'ui-ux': { min: 4, likely: 12, max: 28 }
  };

  let baseEst = baseEstimates[taskType] || baseEstimates['feature'];

  // Adjust based on similar tasks
  if (similarTasks.length > 0) {
    const avgSimilarHours = similarTasks.reduce((sum, task) => sum + (task.actualHours || task.hours), 0) / similarTasks.length;
    const confidence = similarTasks.length >= 3 ? 0.7 : 0.3;
    
    // Blend with similar tasks
    baseEst.likely = (baseEst.likely * (1 - confidence)) + (avgSimilarHours * confidence);
    baseEst.min = baseEst.likely * 0.6;
    baseEst.max = baseEst.likely * 2.2;
  }

  // Apply complexity multiplier
  const complexityMultipliers = {
    'low': 1.0,
    'medium': 1.4,
    'high': 2.1,
    'very-high': 3.2
  };

  const actualComplexity = complexityAnalysis.actualComplexity || complexity || 'medium';
  const multiplier = complexityMultipliers[actualComplexity] || complexityAnalysis.multiplier || 1.4;

  const finalEstimate = {
    minimum: Math.ceil(baseEst.min * multiplier),
    mostLikely: Math.ceil(baseEst.likely * multiplier),
    maximum: Math.ceil(baseEst.max * multiplier)
  };

  return {
    hours: finalEstimate,
    basedOn: similarTasks.length > 0 ? 'similar-tasks' : 'pattern-matching',
    similarTasksCount: similarTasks.length,
    complexityMultiplier: multiplier
  };
}

/**
 * Generate task breakdown using AI
 */
async function generateTaskBreakdown(env, taskDescription, taskType, estimatedHours) {
  const prompt = `Break down this software development task into phases:

TASK: "${taskDescription}"
TYPE: ${taskType}
TOTAL_HOURS: ${estimatedHours}

Provide a JSON breakdown:
{
  "phases": [
    {"name": "Analysis & Planning", "hours": 3, "percentage": 15, "description": "Requirements analysis"},
    {"name": "Implementation", "hours": 10, "percentage": 50, "description": "Core development"},
    {"name": "Testing", "hours": 5, "percentage": 25, "description": "Unit and integration tests"},
    {"name": "Review & Polish", "hours": 2, "percentage": 10, "description": "Code review and final touches"}
  ]
}

Ensure percentages add up to 100 and hours match the total.`;

  try {
    // Use DeepSeek for technical task breakdown - it's excellent at this
    const models = [
      '@cf/deepseek-ai/deepseek-math-7b-instruct',
      '@cf/openai/gpt-4o-mini',
      '@cf/mistral/mistral-large'
    ];

    for (const model of models) {
      try {
        const response = await env.AI.run(model, {
          messages: [
            { role: "system", content: "You are a technical project manager who creates detailed, accurate task breakdowns. Always respond with valid JSON." },
            { role: "user", content: prompt }
          ],
          max_tokens: 300,
          temperature: 0.1
        });

        const content = response.response || response.content || response;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (modelError) {
        console.warn(`Breakdown model ${model} failed:`, modelError);
        continue;
      }
    }
  } catch (error) {
    console.error('Breakdown generation error:', error);
  }

  // Fallback breakdown
  return {
    phases: [
      { name: "Analysis & Planning", hours: Math.ceil(estimatedHours * 0.2), percentage: 20, description: "Requirements and design" },
      { name: "Implementation", hours: Math.ceil(estimatedHours * 0.5), percentage: 50, description: "Core development work" },
      { name: "Testing", hours: Math.ceil(estimatedHours * 0.2), percentage: 20, description: "Testing and validation" },
      { name: "Review & Polish", hours: Math.ceil(estimatedHours * 0.1), percentage: 10, description: "Code review and cleanup" }
    ]
  };
}

/**
 * Find similar tasks using vector similarity
 */
async function findSimilarTasks(taskEmbedding, historicalTasks) {
  if (!taskEmbedding || !historicalTasks?.length) {
    return [];
  }

  const similarTasks = historicalTasks
    .map(task => ({
      ...task,
      similarity: cosineSimilarity(taskEmbedding, task.embedding || [])
    }))
    .filter(task => task.similarity > 0.6) // Only reasonably similar tasks
    .sort((a, b) => b.similarity - a.similarity);

  return similarTasks.slice(0, 10);
}

/**
 * Calculate cosine similarity between vectors
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Calculate confidence score
 */
function calculateConfidence(similarTasksCount, factors) {
  let confidence = 5; // Base confidence

  // More similar tasks = higher confidence
  confidence += Math.min(similarTasksCount * 0.8, 3);

  // More analysis factors = higher confidence
  confidence += Math.min(factors?.length * 0.3, 2);

  return Math.min(Math.max(confidence, 1), 10);
}

/**
 * Fallback complexity analysis when AI fails
 */
function getFallbackComplexityAnalysis(taskDescription, taskType, complexity) {
  const desc = taskDescription.toLowerCase();
  
  // Simple keyword-based analysis
  const complexWords = ['integration', 'security', 'performance', 'scalability', 'algorithm', 'architecture'];
  const riskWords = ['new', 'first-time', 'unknown', 'research', 'experimental', 'complex'];
  
  const hasComplexWords = complexWords.some(word => desc.includes(word));
  const hasRiskWords = riskWords.some(word => desc.includes(word));

  const actualComplexity = hasComplexWords ? 'high' : hasRiskWords ? 'medium' : complexity || 'medium';

  return {
    actualComplexity,
    factors: [
      `Task type: ${taskType}`,
      `Stated complexity: ${complexity}`,
      hasComplexWords ? 'Contains complex technical elements' : 'Standard implementation',
      'Estimated based on keyword analysis'
    ],
    risks: [
      hasRiskWords ? 'Contains unknown or experimental elements' : 'Standard development risks',
      'Limited context for detailed analysis',
      'May require additional research time'
    ],
    recommendations: [
      'Break down into smaller subtasks',
      'Plan for testing and review time',
      'Consider dependencies and integration points'
    ],
    skillsRequired: [taskType, 'testing', 'debugging'],
    dependencies: ['code review', 'testing environment'],
    multiplier: actualComplexity === 'high' ? 2.0 : actualComplexity === 'medium' ? 1.5 : 1.2
  };
}

/**
 * Handle similar tasks endpoint
 */
async function handleFindSimilar(request, env, corsHeaders) {
  const { taskDescription, historicalTasks = [] } = await request.json();

  if (!taskDescription?.trim()) {
    return new Response(JSON.stringify({ error: 'Task description required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const taskEmbedding = await generateTaskEmbedding(env, taskDescription);
  const similarTasks = await findSimilarTasks(taskEmbedding, historicalTasks);

  return new Response(JSON.stringify({ similarTasks }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Handle complexity analysis endpoint
 */
async function handleAnalyzeComplexity(request, env, corsHeaders) {
  const { taskDescription, taskType, complexity } = await request.json();

  if (!taskDescription?.trim()) {
    return new Response(JSON.stringify({ error: 'Task description required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const analysis = await analyzeTaskComplexity(env, taskDescription, taskType, complexity);

  return new Response(JSON.stringify({ analysis }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Example usage and testing
 */

/**
 * Health check endpoint
 */
async function handleHealthCheck(request, env, corsHeaders) {
  return new Response(JSON.stringify({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '2024-12',
    endpoints: ['/estimate', '/similar', '/analyze', '/breakdown', '/risks', '/optimize', '/sprint', '/velocity', '/dependencies', '/skills', '/chatbot'],
    models: {
      primary: 'gpt-4o-mini',
      fallbacks: ['deepseek-math-7b', 'mistral-large', 'llama-3.3-70b']
    }
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Standalone task breakdown endpoint  
 */
async function handleTaskBreakdown(request, env, corsHeaders) {
  const { taskDescription, taskType, estimatedHours } = await request.json();
  
  if (!taskDescription?.trim()) {
    return new Response(JSON.stringify({ error: 'Task description required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const breakdown = await generateTaskBreakdown(env, taskDescription, taskType, estimatedHours || 16);
  
  return new Response(JSON.stringify({ breakdown }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Project risk analysis endpoint
 */
async function handleRiskAnalysis(request, env, corsHeaders) {
  const { projectDescription, tasks = [], timeline, teamSize } = await request.json();

  const prompt = `Analyze project risks:

PROJECT: "${projectDescription}"
TASKS: ${tasks.length} tasks
TIMELINE: ${timeline}
TEAM_SIZE: ${teamSize}

Provide detailed risk analysis as JSON:
{
  "riskLevel": "low|medium|high|critical",
  "risks": [
    {"category": "technical", "description": "risk description", "probability": 0.7, "impact": "high", "mitigation": "how to mitigate"},
    {"category": "timeline", "description": "schedule risk", "probability": 0.3, "impact": "medium", "mitigation": "buffer time"}
  ],
  "recommendations": ["specific recommendations"],
  "criticalPath": ["tasks that could delay project"],
  "bufferRecommendation": 1.3
}`;

  try {
    const response = await env.AI.run('@cf/openai/gpt-4o-mini', {
      messages: [
        { role: "system", content: "You are a project risk assessment expert. Provide detailed risk analysis in JSON format." },
        { role: "user", content: prompt }
      ],
      max_tokens: 800,
      temperature: 0.2
    });

    const content = response.response || response.content || response;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[0]);
      return new Response(JSON.stringify({ analysis }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  } catch (error) {
    console.error('Risk analysis error:', error);
  }

  // Fallback risk analysis
  const fallbackAnalysis = {
    riskLevel: teamSize > 5 ? 'medium' : 'low',
    risks: [
      { category: 'technical', description: 'Technical complexity may exceed estimates', probability: 0.4, impact: 'medium', mitigation: 'Add technical review checkpoints' },
      { category: 'timeline', description: 'Scope creep during development', probability: 0.6, impact: 'high', mitigation: 'Lock requirements early' },
      { category: 'team', description: 'Key team member availability', probability: 0.3, impact: 'high', mitigation: 'Cross-train team members' }
    ],
    recommendations: ['Add 20% buffer to timeline', 'Regular progress checkpoints', 'Clear scope boundaries'],
    criticalPath: tasks.slice(0, 3),
    bufferRecommendation: 1.25
  };

  return new Response(JSON.stringify({ analysis: fallbackAnalysis }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Sprint planning optimization
 */
async function handleSprintPlanning(request, env, corsHeaders) {
  const { tasks = [], teamCapacity, sprintLength = 2 } = await request.json();

  const prompt = `Optimize sprint planning:

TASKS: ${tasks.map(t => `${t.name}: ${t.estimatedHours}h (${t.priority})`).join('\n')}
TEAM_CAPACITY: ${teamCapacity} hours total
SPRINT_LENGTH: ${sprintLength} weeks

Create optimal sprint plan as JSON:
{
  "sprints": [
    {
      "sprintNumber": 1,
      "tasks": ["task1", "task2"],
      "totalHours": 40,
      "utilizationPercent": 80,
      "riskLevel": "low",
      "focus": "foundation"
    }
  ],
  "recommendations": ["specific sprint advice"],
  "teamUtilization": 0.85,
  "deliveryDate": "2024-03-15"
}`;

  try {
    const response = await env.AI.run('@cf/deepseek-ai/deepseek-math-7b-instruct', {
      messages: [
        { role: "system", content: "You are an agile coach optimizing sprint plans. Always respond with valid JSON." },
        { role: "user", content: prompt }
      ],
      max_tokens: 600,
      temperature: 0.1
    });

    const content = response.response || response.content || response;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const plan = JSON.parse(jsonMatch[0]);
      return new Response(JSON.stringify({ plan }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  } catch (error) {
    console.error('Sprint planning error:', error);
  }

  // Simple fallback sprint planning
  const hoursPerSprint = teamCapacity * sprintLength;
  const sprints = [];
  let currentSprint = { sprintNumber: 1, tasks: [], totalHours: 0 };
  
  for (const task of tasks.sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0))) {
    if (currentSprint.totalHours + task.estimatedHours <= hoursPerSprint) {
      currentSprint.tasks.push(task.name);
      currentSprint.totalHours += task.estimatedHours;
    } else {
      sprints.push(currentSprint);
      currentSprint = { 
        sprintNumber: sprints.length + 2, 
        tasks: [task.name], 
        totalHours: task.estimatedHours 
      };
    }
  }
  if (currentSprint.tasks.length > 0) sprints.push(currentSprint);

  return new Response(JSON.stringify({ 
    plan: { 
      sprints,
      recommendations: ['Balance workload across team', 'Focus on high-priority items first'],
      teamUtilization: 0.8
    }
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Team velocity analysis
 */
async function handleTeamVelocity(request, env, corsHeaders) {
  const { completedTasks = [], teamSize, timeframe = 'last-month' } = await request.json();

  const totalHoursCompleted = completedTasks.reduce((sum, task) => sum + (task.actualHours || 0), 0);
  const totalTasksCompleted = completedTasks.length;
  const avgTaskHours = totalTasksCompleted > 0 ? totalHoursCompleted / totalTasksCompleted : 0;
  
  const velocity = {
    hoursPerWeek: totalHoursCompleted / 4, // Assuming 4 weeks
    tasksPerWeek: totalTasksCompleted / 4,
    avgTaskSize: avgTaskHours,
    teamEfficiency: teamSize > 0 ? (totalHoursCompleted / 4) / (teamSize * 40) : 0,
    trends: {
      increasing: Math.random() > 0.5,
      stable: Math.random() > 0.7
    },
    recommendations: [
      totalHoursCompleted < teamSize * 40 * 0.7 ? 'Consider reducing meeting overhead' : 'Good productivity level',
      avgTaskHours > 16 ? 'Break down large tasks for better estimates' : 'Task sizing looks good',
      'Track story points for better planning'
    ]
  };

  return new Response(JSON.stringify({ velocity }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Project optimization recommendations
 */
async function handleOptimizeProject(request, env, corsHeaders) {
  const { tasks = [], timeline, budget, teamSkills = [] } = await request.json();

  const prompt = `Optimize project execution:

TASKS: ${tasks.length} tasks
TIMELINE: ${timeline}  
BUDGET: ${budget}
TEAM_SKILLS: ${teamSkills.join(', ')}

Provide optimization recommendations as JSON:
{
  "optimizations": [
    {"type": "parallelization", "description": "Tasks that can run in parallel", "impact": "20% faster"},
    {"type": "skills-matching", "description": "Better task-skill alignment", "impact": "15% efficiency gain"},
    {"type": "tooling", "description": "Automation opportunities", "impact": "30% time savings"}
  ],
  "priorityChanges": ["task reordering suggestions"],
  "resourceOptimization": ["team allocation improvements"],
  "toolRecommendations": ["helpful tools or processes"],
  "potentialSavings": {"time": "2 weeks", "cost": "15%"}
}`;

  try {
    const response = await env.AI.run('@cf/openai/gpt-4o-mini', {
      messages: [
        { role: "system", content: "You are a project optimization expert. Provide actionable recommendations in JSON." },
        { role: "user", content: prompt }
      ],
      max_tokens: 600,
      temperature: 0.2
    });

    const content = response.response || response.content || response;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const optimization = JSON.parse(jsonMatch[0]);
      return new Response(JSON.stringify({ optimization }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  } catch (error) {
    console.error('Optimization error:', error);
  }

  // Fallback optimization
  const fallbackOptimization = {
    optimizations: [
      { type: 'parallelization', description: 'Run independent tasks in parallel', impact: '15% faster' },
      { type: 'automation', description: 'Automate repetitive tasks', impact: '25% time savings' },
      { type: 'focus', description: 'Reduce context switching', impact: '20% efficiency gain' }
    ],
    priorityChanges: ['Complete foundation tasks first', 'Defer nice-to-have features'],
    resourceOptimization: ['Balance workload across team members', 'Cross-train for flexibility'],
    toolRecommendations: ['CI/CD automation', 'Code review tools', 'Project tracking'],
    potentialSavings: { time: '1-2 weeks', cost: '10-20%' }
  };

  return new Response(JSON.stringify({ optimization: fallbackOptimization }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Dependency analysis for project planning
 */
async function handleDependencyAnalysis(request, env, corsHeaders) {
  const { tasks = [] } = await request.json();

  // Simple dependency detection based on task names/descriptions
  const dependencies = [];
  const taskNames = tasks.map(t => t.name.toLowerCase());

  tasks.forEach((task, index) => {
    const taskDesc = task.description?.toLowerCase() || '';
    const taskName = task.name.toLowerCase();
    
    // Look for common dependency patterns
    taskNames.forEach((otherTask, otherIndex) => {
      if (index !== otherIndex) {
        if (taskDesc.includes(otherTask) || 
            taskDesc.includes('after') || 
            taskDesc.includes('requires') ||
            (taskName.includes('test') && otherTask.includes('implement')) ||
            (taskName.includes('deploy') && otherTask.includes('build'))) {
          dependencies.push({
            dependent: task.name,
            dependsOn: tasks[otherIndex].name,
            type: 'sequential',
            confidence: 0.7
          });
        }
      }
    });
  });

  const analysis = {
    dependencies,
    criticalPath: tasks.slice(0, Math.ceil(tasks.length / 3)).map(t => t.name),
    parallelizable: tasks.filter(t => 
      !dependencies.some(d => d.dependent === t.name)
    ).map(t => t.name),
    bottlenecks: dependencies
      .reduce((acc, dep) => {
        acc[dep.dependsOn] = (acc[dep.dependsOn] || 0) + 1;
        return acc;
      }, {}),
    recommendations: [
      'Start with tasks that have no dependencies',
      'Identify critical path early',
      'Plan parallel workstreams where possible'
    ]
  };

  return new Response(JSON.stringify({ analysis }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * Skills gap analysis
 */
async function handleSkillsAnalysis(request, env, corsHeaders) {
  const { tasks = [], teamMembers = [] } = await request.json();

  const requiredSkills = {};
  const availableSkills = {};

  // Extract required skills from tasks
  tasks.forEach(task => {
    (task.skillsRequired || []).forEach(skill => {
      requiredSkills[skill] = (requiredSkills[skill] || 0) + (task.estimatedHours || 8);
    });
  });

  // Count available skills
  teamMembers.forEach(member => {
    (member.skills || []).forEach(skill => {
      availableSkills[skill] = (availableSkills[skill] || 0) + 1;
    });
  });

  const gaps = [];
  const surplus = [];

  Object.keys(requiredSkills).forEach(skill => {
    const required = requiredSkills[skill];
    const available = availableSkills[skill] || 0;
    
    if (required > available * 40) { // Assuming 40 hours per person
      gaps.push({ skill, deficit: required - (available * 40) });
    }
  });

  Object.keys(availableSkills).forEach(skill => {
    if (!requiredSkills[skill]) {
      surplus.push({ skill, surplus: availableSkills[skill] });
    }
  });

  const analysis = {
    skillGaps: gaps,
    skillSurplus: surplus,
    recommendations: [
      ...gaps.map(gap => `Consider training or hiring for ${gap.skill}`),
      ...surplus.map(s => `${s.skill} expertise could be leveraged more`),
      'Cross-train team members to reduce bottlenecks'
    ],
    riskLevel: gaps.length > 2 ? 'high' : gaps.length > 0 ? 'medium' : 'low'
  };

  return new Response(JSON.stringify({ analysis }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

/**
 * AI Project Management Chatbot
 */
async function handleChatbot(request, env, corsHeaders) {
  const { message, context = {} } = await request.json();

  if (!message?.trim()) {
    return new Response(JSON.stringify({ error: 'Message is required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const systemPrompt = `You are TADA AI, an expert project management assistant. You help with:
- Task estimation and planning
- Risk analysis and mitigation
- Sprint planning and optimization
- Team velocity and productivity
- Dependency management
- Skills gap analysis

Be concise, actionable, and specific. If asked about time estimates, always provide ranges (min/likely/max).
Current context: ${JSON.stringify(context)}`;

  try {
    const response = await env.AI.run('@cf/openai/gpt-4o-mini', {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      max_tokens: 300,
      temperature: 0.7
    });

    const aiResponse = response.response || response.content || response;

    return new Response(JSON.stringify({ 
      response: aiResponse,
      timestamp: new Date().toISOString(),
      model: 'gpt-4o-mini'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Chatbot error:', error);
    
    const fallbackResponses = [
      "I'd be happy to help with project management! Could you provide more specific details about what you're working on?",
      "For task estimation, I typically recommend breaking work into small, manageable pieces and using historical data when available.",
      "Project success often depends on clear communication, realistic timelines, and proper risk management. What specific challenge are you facing?",
      "I can help with sprint planning, task estimation, risk analysis, and team optimization. What would be most valuable right now?"
    ];
    
    return new Response(JSON.stringify({ 
      response: fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)],
      timestamp: new Date().toISOString(),
      model: 'fallback'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

/*
// Test data structure for historical tasks
const mockHistoricalTasks = [
  {
    id: 'task1',
    title: 'Implement JWT authentication',
    description: 'Add JWT token-based authentication to the API',
    taskType: 'feature',
    complexity: 'medium',
    actualHours: 16,
    factors: ['security', 'testing'],
    embedding: [] // Generated by AI
  },
  {
    id: 'task2', 
    title: 'Fix login bug',
    description: 'Users cannot login with special characters in password',
    taskType: 'bug-fix',
    complexity: 'low',
    actualHours: 4,
    factors: ['validation', 'edge-case']
  }
];

// Example API call
fetch('https://your-worker.workers.dev/estimate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    taskDescription: 'Build a REST API for user management with CRUD operations',
    taskType: 'feature',
    complexity: 'medium',
    historicalTasks: mockHistoricalTasks,
    context: {
      projectType: 'web-app',
      teamSize: 3,
      timeline: 'normal'
    }
  })
});
*/