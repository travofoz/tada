// AI Task Estimation Demo with Mock Freelancer Projects
const mockProjects = [
  {
    title: "E-commerce Shopify App",
    tasks: [
      { name: "OAuth2 authentication with Shopify API", type: "integration", complexity: "medium", actualHours: 12 },
      { name: "Product sync webhook handlers", type: "feature", complexity: "high", actualHours: 18 },
      { name: "Admin dashboard React components", type: "ui-ux", complexity: "medium", actualHours: 14 },
      { name: "Database schema design and migrations", type: "feature", complexity: "low", actualHours: 6 },
      { name: "Unit tests for webhook processing", type: "testing", complexity: "medium", actualHours: 8 }
    ]
  },
  {
    title: "SaaS Analytics Platform",
    tasks: [
      { name: "Real-time event tracking API", type: "feature", complexity: "very-high", actualHours: 32 },
      { name: "Chart.js data visualization components", type: "ui-ux", complexity: "high", actualHours: 22 },
      { name: "PostgreSQL query optimization", type: "optimization", complexity: "high", actualHours: 16 },
      { name: "Redis caching layer implementation", type: "feature", complexity: "medium", actualHours: 10 },
      { name: "CSV export functionality", type: "feature", complexity: "low", actualHours: 4 }
    ]
  },
  {
    title: "Mobile App Backend",
    tasks: [
      { name: "JWT authentication middleware", type: "feature", complexity: "medium", actualHours: 8 },
      { name: "Push notification service integration", type: "integration", complexity: "high", actualHours: 20 },
      { name: "File upload with AWS S3", type: "integration", complexity: "medium", actualHours: 12 },
      { name: "REST API rate limiting", type: "feature", complexity: "low", actualHours: 6 },
      { name: "API documentation with Swagger", type: "documentation", complexity: "low", actualHours: 5 }
    ]
  }
];

// Tasks to estimate (new freelancer projects)
const tasksToEstimate = [
  {
    description: "Build a real-time chat system with WebSocket connections, message persistence, and typing indicators",
    type: "feature",
    complexity: "very-high"
  },
  {
    description: "Implement OAuth2 login with Google, Facebook, and GitHub for user authentication",
    type: "integration", 
    complexity: "medium"
  },
  {
    description: "Create responsive dashboard with drag-and-drop kanban boards using React DnD",
    type: "ui-ux",
    complexity: "high"
  },
  {
    description: "Fix memory leak in Node.js server causing crashes under high load",
    type: "bug-fix",
    complexity: "high"
  },
  {
    description: "Optimize PostgreSQL queries for large dataset analytics (10M+ records)",
    type: "optimization",
    complexity: "very-high"
  },
  {
    description: "Write comprehensive API documentation with code examples",
    type: "documentation", 
    complexity: "medium"
  },
  {
    description: "Build automated testing pipeline with Jest and Cypress",
    type: "testing",
    complexity: "high"
  },
  {
    description: "Refactor legacy jQuery code to modern React components",
    type: "refactor",
    complexity: "high"
  }
];

async function estimateWithAI(task, model) {
  const prompt = `You are an expert freelance developer estimating project tasks.

HISTORICAL DATA:
${mockProjects.map(project => 
  `${project.title}:\n${project.tasks.map(t => 
    `- ${t.name} (${t.type}, ${t.complexity}): ${t.actualHours}h`
  ).join('\n')}`
).join('\n\n')}

TASK TO ESTIMATE:
Description: ${task.description}
Type: ${task.type}
Complexity: ${task.complexity}

Based on the historical data, provide a time estimate in this EXACT format:
ESTIMATE: X-Y hours (most likely Z hours)
REASONING: Brief explanation
RISKS: Main risks that could increase time`;

  try {
    const body = {
      model,
      temperature: 0.3, // Lower temperature for consistent estimates
      max_tokens: 200
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are an expert project estimator. Be precise and concise.' },
        { role: 'user', content: prompt }
      ];
    }

    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify(body)
    });
    
    const result = await response.json();
    
    if (result.success) {
      let text = '';
      
      if (model.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || 'No response';
      } else {
        text = result.response?.response || result.response?.content || 'No response';
      }
      
      return {
        model,
        status: 'success',
        estimation: text,
        tokens: result.response?.usage?.total_tokens || 0
      };
    } else {
      return { model, status: 'error', error: result.error };
    }
  } catch (error) {
    return { model, status: 'error', error: error.message };
  }
}

async function runEstimationDemo() {
  const workingModels = [
    '@cf/openai/gpt-oss-20b',
    '@cf/openai/gpt-oss-120b', 
    '@cf/meta/llama-3.1-8b-instruct',
    '@cf/meta/llama-3-8b-instruct'
  ];
  
  console.log('🚀 AI TASK ESTIMATION DEMO');
  console.log('Testing freelancer project estimates with mock data\n');
  
  for (let i = 0; i < Math.min(4, tasksToEstimate.length); i++) {
    const task = tasksToEstimate[i];
    console.log(`📋 TASK ${i+1}: ${task.description.substring(0, 60)}...`);
    console.log(`   Type: ${task.type}, Complexity: ${task.complexity}\n`);
    
    for (const model of workingModels.slice(0, 2)) { // Test with 2 models per task
      console.log(`🤖 ${model}:`);
      const result = await estimateWithAI(task, model);
      
      if (result.status === 'success') {
        console.log(`   ${result.estimation}`);
        console.log(`   (${result.tokens} tokens)\n`);
      } else {
        console.log(`   ❌ Error: ${result.error}\n`);
      }
      
      // Delay between requests
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('─'.repeat(80));
    console.log('');
  }
  
  console.log('🎯 Demo completed! This shows how AI can estimate freelancer tasks');
  console.log('   using historical project data for better accuracy.');
}

runEstimationDemo();