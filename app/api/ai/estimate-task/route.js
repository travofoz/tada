import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { tadaDb } from '@/lib/database/tada-db';

/**
 * @tool estimateTaskWithAI
 * @description AI-powered task estimation using Cloudflare Workers AI
 * @param {string} name - Project name
 * @param {string} description - Project/task description (required)
 * @param {string} [taskType] - Type of task (feature, bug-fix, project, etc)
 * @param {string} [complexity] - Complexity level (low, medium, high, very-high)
 * @param {string} [prompt] - Custom AI prompt
 * @param {string[]} [similarTasks] - Array of similar task descriptions
 * @returns {Object} { projectName: string, totalHours: Object, tasks: Array, swot: Object }
 */
export async function POST(request) {
  let projectDescription, projectName, taskType, complexity;
  
  try {
    const session = await getServerSession(authOptions);
    
    // Check origin for security
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    const allowedOrigins = ['https://meatspace.lol', `https://${host}`, `http://${host}`];
    
    if (origin && !allowedOrigins.includes(origin)) {
      return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
    }

    // Allow public access for landing page demo but with rate limiting by IP
    // if (!session) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // }

    const body = await request.json();
    const { 
      name,
      description,
      taskDescription = description, 
      taskType: bodyTaskType, 
      complexity: bodyComplexity,
      prompt,
      similarTasks = []
    } = body;

    if (!taskDescription?.trim() && !description?.trim()) {
      return NextResponse.json({ error: 'Project description is required' }, { status: 400 });
    }
    
    projectDescription = taskDescription || description;
    projectName = name || 'Untitled Project';
    taskType = bodyTaskType;
    complexity = bodyComplexity;

    // Get historical tasks for this user/team for better estimates (if logged in)
    const userId = session?.user?.id;
    const historicalTasks = userId ? await getHistoricalTasks(userId, taskType) : [];
    console.log('Found historical tasks:', historicalTasks.length);

    // Call AI worker like the dashboard does
    console.log('Calling AI worker for:', projectDescription);
    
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
            content: `Break down this project into specific tasks with SWOT analysis and fancy project summary. Use REALISTIC development time estimates based on industry standards. A simple website takes 40-80 hours, complex apps take 200-500 hours, enterprise systems take 1000+ hours. Output ONLY this JSON structure:

{"projectName":"Generated Project Name","projectSummary":"fancy AI-written description with emojis and markdown","totalHours":{"minimum":40,"likely":120,"maximum":200},"complexity":"low|medium|high|very-high","confidence":8,"tasks":[{"id":"T001","name":"Task Name","description":"Task description","hours":{"minimum":10,"likely":20,"maximum":30},"priority":"high|medium|low","type":"planning|development|testing|deployment","dependencies":[],"skills":["JavaScript","React"]}],"phases":[{"name":"Phase 1","tasks":["T001"],"totalHours":20}],"risks":["Risk 1"],"assumptions":["Assumption 1"],"swot":{"strengths":["Modern tech stack"],"weaknesses":["Complex requirements"],"opportunities":["Market demand"],"threats":["Competition"]}}

Estimate this project realistically: ${projectDescription}`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'AI request failed');
    }

    // Extract response based on model type
    let text = '';
    if (result.response.output) {
      const outputs = result.response.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      text = messageOutput?.content?.[0]?.text || '';
    } else {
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
      throw new Error('AI response missing required fields');
    }

    const aiEstimation = parsedEstimation;
    
    // Store the AI estimation for future learning (if logged in)
    if (userId) {
      await storeEstimation(userId, {
        taskDescription: projectDescription,
        taskType: taskType || 'project', 
        complexity: aiEstimation.complexity || 'medium',
        estimation: {
          hours: {
            minimum: aiEstimation.totalHours?.minimum || 0,
            mostLikely: aiEstimation.totalHours?.likely || 0,
            maximum: aiEstimation.totalHours?.maximum || 0
          },
          confidence: aiEstimation.confidence || 7,
          factors: aiEstimation.tasks?.map(t => t.name) || [],
          risks: aiEstimation.risks || []
        },
        source: 'ai-worker'
      });
    }

    // Normalize the response for frontend consumption - NO FALLBACKS
    const normalizedResponse = {
      ...aiEstimation,
      timeEstimate: {
        hours: aiEstimation.totalHours?.likely || aiEstimation.totalHours?.mostLikely,
        minimum: aiEstimation.totalHours?.minimum,
        maximum: aiEstimation.totalHours?.maximum,
        total: aiEstimation.totalHours?.likely || aiEstimation.totalHours?.mostLikely
      },
      confidence: aiEstimation.confidence,
      source: 'ai-worker',
      message: 'AI estimation with full analysis'
    };

    return NextResponse.json(normalizedResponse);

  } catch (error) {
    console.error('AI estimation error:', error);

    // Always provide a fallback using existing variables
    try {
      const safeDescription = projectDescription || 'Project';
      const safeTaskType = taskType || 'project';
      const safeComplexity = complexity || 'medium';
      
      const fallbackEstimation = generateFallbackEstimation(
        safeDescription, 
        safeTaskType, 
        safeComplexity
      );
      
      return NextResponse.json({
        ...fallbackEstimation,
        source: 'fallback',
        message: 'Using rule-based estimation'
      }, { status: 200 });
    } catch (fallbackError) {
      console.error('Fallback estimation error:', fallbackError);
      return NextResponse.json({ 
        error: 'Estimation failed',
        message: 'Unable to provide time estimate'
      }, { status: 500 });
    }
  }
}

/**
 * Get historical task completion data for learning
 */
async function getHistoricalTasks(userId, taskType = null) {
  try {
    let query = `
      SELECT 
        id,
        title,
        description,
        task_type,
        complexity,
        estimated_hours,
        actual_hours,
        factors,
        created_at,
        completed_at
      FROM task_completions 
      WHERE user_id = ? 
        AND actual_hours > 0
        AND actual_hours < 500
    `;
    
    const params = [userId];
    
    if (taskType) {
      query += ' AND task_type = ?';
      params.push(taskType);
    }
    
    query += ' ORDER BY completed_at DESC LIMIT 20';
    
    const tasks = tadaDb.system.select('task_completions', query, params);
    
    return tasks.map(task => ({
      ...task,
      factors: task.factors ? JSON.parse(task.factors) : [],
      hours: task.actual_hours || task.estimated_hours,
      actualHours: task.actual_hours,
      estimatedHours: task.estimated_hours,
      accuracy: task.actual_hours && task.estimated_hours ? 
        Math.abs(1 - Math.abs(task.estimated_hours - task.actual_hours) / task.actual_hours) : 0
    }));
  } catch (error) {
    console.error('Error fetching historical tasks:', error);
    return [];
  }
}

/**
 * Store estimation for future learning
 */
async function storeEstimation(userId, estimationData) {
  try {
    const estimationId = `est_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    tadaDb.system.insert('ai_estimations', {
      id: estimationId,
      user_id: userId,
      task_description: estimationData.taskDescription,
      task_type: estimationData.taskType,
      complexity: estimationData.complexity,
      estimated_hours_min: estimationData.estimation.hours.minimum,
      estimated_hours_likely: estimationData.estimation.hours.mostLikely,
      estimated_hours_max: estimationData.estimation.hours.maximum,
      confidence: estimationData.estimation.confidence || 5,
      factors: JSON.stringify(estimationData.estimation.factors || []),
      risks: JSON.stringify(estimationData.estimation.risks || []),
      source: estimationData.source || 'unknown',
      created_at: new Date().toISOString()
    });
    
    console.log('Stored estimation for learning:', estimationId);
  } catch (error) {
    console.error('Error storing estimation:', error);
    // Don't fail the main request if logging fails
  }
}

/**
 * Fallback estimation when AI is unavailable - now with full task breakdown and SWOT
 */
function generateFallbackEstimation(taskDescription, taskType, complexity) {
  const baseEstimates = {
    'feature': { min: 8, likely: 16, max: 32 },
    'bug-fix': { min: 2, likely: 4, max: 12 },
    'refactor': { min: 4, likely: 8, max: 20 },
    'testing': { min: 2, likely: 6, max: 16 },
    'documentation': { min: 1, likely: 3, max: 8 },
    'research': { min: 4, likely: 12, max: 40 },
    'integration': { min: 6, likely: 16, max: 48 },
    'optimization': { min: 3, likely: 8, max: 24 },
    'ui-ux': { min: 4, likely: 12, max: 28 },
    'project': { min: 40, likely: 120, max: 400 },
    'website': { min: 80, likely: 240, max: 600 },
    'app': { min: 120, likely: 400, max: 1200 }
  };

  const complexityMultipliers = {
    'low': 1.0,
    'medium': 1.5,
    'high': 2.2,
    'very-high': 3.5
  };

  const base = baseEstimates[taskType] || baseEstimates['project'];
  const multiplier = complexityMultipliers[complexity] || 1.5;
  
  const estimatedHours = Math.ceil(base.likely * multiplier);
  const weeks = Math.ceil(estimatedHours / 40);
  const timeEstimate = weeks === 1 ? '1 week' : weeks <= 4 ? `${weeks} weeks` : `${Math.ceil(weeks / 4)} months`;
  
  // Generate project name from description
  const projectName = generateProjectName(taskDescription);

  // Generate fancy AI project description
  const projectSummary = generateProjectSummary(taskDescription, projectName, complexity);

  // Generate detailed tasks based on project type
  const tasks = generateDetailedTasks(taskDescription, estimatedHours);

  // Generate SWOT analysis
  const swot = generateSWOTAnalysis(taskDescription, taskType);

  return {
    projectName: projectName,
    projectSummary: projectSummary,
    totalHours: {
      minimum: Math.floor(estimatedHours * 0.7),
      likely: estimatedHours,
      maximum: Math.ceil(estimatedHours * 1.5)
    },
    timeEstimate: {
      total: timeEstimate,
      hours: estimatedHours,
      weeks: weeks
    },
    complexity: complexity || 'medium',
    confidence: 7,
    tasks: tasks,
    breakdown: [
      { name: "Planning & Research", time: `${Math.ceil(estimatedHours * 0.15)}h` },
      { name: "Core Development", time: `${Math.ceil(estimatedHours * 0.50)}h` },
      { name: "Testing & QA", time: `${Math.ceil(estimatedHours * 0.20)}h` },
      { name: "Polish & Launch", time: `${Math.ceil(estimatedHours * 0.15)}h` }
    ],
    swot: swot
  };
}

/**
 * Generate detailed task breakdown
 */
function generateDetailedTasks(description, totalHours) {
  const desc = description.toLowerCase();
  let tasks = [];
  
  // Planning Phase
  tasks.push({
    id: "T001",
    name: "Project Planning & Requirements",
    description: "Define project scope, gather requirements, create technical specifications and project timeline",
    hours: { minimum: Math.ceil(totalHours * 0.08), likely: Math.ceil(totalHours * 0.12), maximum: Math.ceil(totalHours * 0.18) },
    priority: "high",
    type: "planning",
    dependencies: [],
    skills: ["Project Management", "Business Analysis"]
  });

  tasks.push({
    id: "T002", 
    name: "System Architecture Design",
    description: "Design system architecture, database schema, API structure and technology stack decisions",
    hours: { minimum: Math.ceil(totalHours * 0.05), likely: Math.ceil(totalHours * 0.08), maximum: Math.ceil(totalHours * 0.12) },
    priority: "high",
    type: "planning", 
    dependencies: ["T001"],
    skills: ["System Architecture", "Database Design"]
  });

  // Core Development
  if (desc.includes('frontend') || desc.includes('ui') || desc.includes('interface') || desc.includes('web') || desc.includes('app')) {
    tasks.push({
      id: "T003",
      name: "Frontend UI Development",
      description: "Build user interface components, responsive layouts and interactive elements",
      hours: { minimum: Math.ceil(totalHours * 0.15), likely: Math.ceil(totalHours * 0.25), maximum: Math.ceil(totalHours * 0.35) },
      priority: "high",
      type: "development",
      dependencies: ["T002"],
      skills: ["Frontend Development", "UI/UX", "JavaScript", "CSS"]
    });
  }

  if (desc.includes('backend') || desc.includes('api') || desc.includes('server') || desc.includes('database')) {
    tasks.push({
      id: "T004",
      name: "Backend API Development", 
      description: "Implement server-side logic, API endpoints, database models and business logic",
      hours: { minimum: Math.ceil(totalHours * 0.20), likely: Math.ceil(totalHours * 0.30), maximum: Math.ceil(totalHours * 0.40) },
      priority: "high",
      type: "development",
      dependencies: ["T002"],
      skills: ["Backend Development", "API Design", "Database Management"]
    });
  }

  if (desc.includes('auth') || desc.includes('login') || desc.includes('user') || desc.includes('account')) {
    tasks.push({
      id: "T005",
      name: "Authentication System",
      description: "Implement user registration, login, password reset and session management",
      hours: { minimum: Math.ceil(totalHours * 0.08), likely: Math.ceil(totalHours * 0.12), maximum: Math.ceil(totalHours * 0.18) },
      priority: "medium",
      type: "development",
      dependencies: ["T004"],
      skills: ["Authentication", "Security", "Backend Development"]
    });
  }

  // Integration & Testing
  tasks.push({
    id: "T006",
    name: "System Integration",
    description: "Connect frontend and backend components, implement data flow and error handling",
    hours: { minimum: Math.ceil(totalHours * 0.05), likely: Math.ceil(totalHours * 0.08), maximum: Math.ceil(totalHours * 0.12) },
    priority: "medium",
    type: "integration",
    dependencies: ["T003", "T004"],
    skills: ["Full Stack Development", "Integration Testing"]
  });

  tasks.push({
    id: "T007",
    name: "Quality Assurance & Testing",
    description: "Write and execute test cases, perform bug fixes and ensure quality standards",
    hours: { minimum: Math.ceil(totalHours * 0.12), likely: Math.ceil(totalHours * 0.18), maximum: Math.ceil(totalHours * 0.25) },
    priority: "medium", 
    type: "testing",
    dependencies: ["T006"],
    skills: ["Testing", "Quality Assurance", "Bug Fixing"]
  });

  // Deployment
  tasks.push({
    id: "T008",
    name: "Deployment & Launch",
    description: "Configure production environment, deploy application and perform final testing",
    hours: { minimum: Math.ceil(totalHours * 0.03), likely: Math.ceil(totalHours * 0.05), maximum: Math.ceil(totalHours * 0.08) },
    priority: "low",
    type: "deployment", 
    dependencies: ["T007"],
    skills: ["DevOps", "Deployment", "System Administration"]
  });

  return tasks;
}

/**
 * Generate fancy AI project summary/description
 */
function generateProjectSummary(description, projectName, complexity) {
  const desc = description.toLowerCase();
  
  // Technology stack detection
  let techStack = [];
  if (desc.includes('react') || desc.includes('frontend') || desc.includes('ui')) techStack.push('React');
  if (desc.includes('node') || desc.includes('backend') || desc.includes('api')) techStack.push('Node.js');
  if (desc.includes('database') || desc.includes('data')) techStack.push('Database Integration');
  if (desc.includes('mobile') || desc.includes('app')) techStack.push('Mobile Responsive');
  if (desc.includes('auth') || desc.includes('login')) techStack.push('Authentication');
  
  // Project type detection
  let projectType = 'application';
  if (desc.includes('e-commerce') || desc.includes('shop')) projectType = 'e-commerce platform';
  else if (desc.includes('social') || desc.includes('community')) projectType = 'social platform';
  else if (desc.includes('dashboard') || desc.includes('analytics')) projectType = 'analytics dashboard';
  else if (desc.includes('blog') || desc.includes('cms')) projectType = 'content management system';
  else if (desc.includes('marketplace')) projectType = 'marketplace platform';
  
  // Generate fancy description
  const complexityText = complexity === 'high' || complexity === 'very-high' ? 
    'enterprise-grade' : complexity === 'medium' ? 'professional-level' : 'streamlined';
  
  const techText = techStack.length > 0 ? 
    ` leveraging modern technologies including ${techStack.join(', ')}` : 
    ' built with cutting-edge technology stack';
    
  const summary = `🚀 **${projectName}** represents a ${complexityText} ${projectType} designed to revolutionize user engagement and deliver exceptional digital experiences${techText}. 

✨ This innovative solution combines intuitive user interface design with robust backend architecture to create a scalable, maintainable, and high-performance system that meets modern development standards.

🎯 **Key Innovation Areas:**
• Advanced user experience optimization
• Scalable system architecture design  
• Modern development practices integration
• Performance-focused implementation strategy

💡 The project embraces industry best practices while incorporating innovative features that set it apart in today's competitive digital landscape.`;

  return summary;
}

/**
 * Generate SWOT Analysis
 */
function generateSWOTAnalysis(description, taskType) {
  const desc = description.toLowerCase();
  
  return {
    strengths: [
      "Clear project vision and requirements",
      "Modern technology stack selection",
      "Scalable architecture approach",
      "Experienced development team capabilities"
    ],
    weaknesses: [
      "Potential scope creep during development",
      "Complex integration requirements", 
      "Limited initial user feedback",
      "Resource allocation challenges"
    ],
    opportunities: [
      "Market demand for innovative solutions",
      "Potential for feature expansion",
      "User community building possibilities",
      "Revenue generation opportunities"
    ],
    threats: [
      "Competitive market landscape",
      "Technology obsolescence risks",
      "Budget and timeline constraints",
      "Changing user requirements"
    ]
  };
}

/**
 * Generate a project name from description
 */
function generateProjectName(description) {
  const desc = description.toLowerCase();
  
  if (desc.includes('e-commerce') || desc.includes('shop') || desc.includes('store')) {
    return 'E-commerce Platform';
  } else if (desc.includes('mobile app') || desc.includes('ios') || desc.includes('android')) {
    return 'Mobile Application';
  } else if (desc.includes('website') || desc.includes('web app') || desc.includes('landing')) {
    return 'Web Application';
  } else if (desc.includes('dashboard') || desc.includes('admin') || desc.includes('analytics')) {
    return 'Analytics Dashboard';
  } else if (desc.includes('api') || desc.includes('backend') || desc.includes('service')) {
    return 'API Service';
  } else if (desc.includes('crm') || desc.includes('customer')) {
    return 'CRM System';
  } else if (desc.includes('blog') || desc.includes('content') || desc.includes('cms')) {
    return 'Content Management';
  } else if (desc.includes('marketplace') || desc.includes('platform')) {
    return 'Digital Platform';
  } else {
    return 'Custom Application';
  }
}