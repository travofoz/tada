// Estimation Realism Test: Which AI gives most realistic estimates?
async function testEstimationRealism(model, projectData) {
  const prompt = `You are a senior project manager with 10+ years experience. Review this exported project data and provide realistic time estimates.

PROJECT EXPORT:
${JSON.stringify(projectData, null, 2)}

TASK: Update all estimated_hours with realistic values based on:
- Task complexity and scope
- Dependencies between tasks  
- Industry standards
- Potential risks and blockers

Return the SAME JSON structure with updated estimated_hours only. Be realistic - not optimistic or pessimistic.`;

  try {
    const startTime = Date.now();
    
    const body = {
      model,
      temperature: 0.2, // Low temperature for consistent estimates
      max_tokens: 1000
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a senior project manager. Provide realistic time estimates based on industry experience.' },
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
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      let text = '';
      
      if (model.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      // Clean and extract JSON
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        text = jsonMatch[0];
      }
      
      // Parse the estimates
      let isValid = false;
      let estimates = null;
      
      try {
        estimates = JSON.parse(text);
        isValid = true;
      } catch (e) {
        isValid = false;
      }
      
      return {
        model: model.split('/').pop(),
        success: true,
        responseTime,
        isValid,
        estimates,
        rawOutput: text.substring(0, 300) + '...'
      };
    }
  } catch (error) {
    return {
      model: model.split('/').pop(),
      success: false,
      error: error.message
    };
  }
  
  return null;
}

function analyzeRealism(originalData, estimates, modelName) {
  if (!estimates?.tasks) return { score: 0, analysis: 'Invalid JSON' };
  
  const originalTasks = originalData.tasks;
  const estimatedTasks = estimates.tasks;
  
  let score = 0;
  let analysis = [];
  let totalOriginal = 0;
  let totalEstimated = 0;
  
  originalTasks.forEach(original => {
    const estimated = estimatedTasks.find(est => est.id === original.id);
    
    if (estimated) {
      totalOriginal += original.estimated_hours;
      totalEstimated += estimated.estimated_hours;
      
      // Score based on reasonableness
      const ratio = estimated.estimated_hours / original.estimated_hours;
      
      if (ratio >= 0.5 && ratio <= 3.0) {
        score += 10; // Reasonable adjustment
      } else if (ratio >= 0.25 && ratio <= 5.0) {
        score += 5; // Acceptable range
      }
      
      // Check for specific task realism
      if (original.name.toLowerCase().includes('authentication') && estimated.estimated_hours < 4) {
        analysis.push('⚠️  Auth too low');
      }
      
      if (original.name.toLowerCase().includes('database') && estimated.estimated_hours < 6) {
        analysis.push('⚠️  Database too low');
      }
      
      if (original.name.toLowerCase().includes('ui') && estimated.estimated_hours < 8) {
        analysis.push('⚠️  UI work underestimated');
      }
      
      if (estimated.estimated_hours > 60) {
        analysis.push('⚠️  Task too large (>60h)');
      }
    }
  });
  
  const totalRatio = totalEstimated / totalOriginal;
  
  // Bonus points for reasonable total adjustments
  if (totalRatio >= 1.2 && totalRatio <= 2.5) {
    score += 20; // Good total adjustment (accounting for real-world factors)
  } else if (totalRatio >= 0.8 && totalRatio <= 3.0) {
    score += 10; // Acceptable total
  }
  
  return {
    score: Math.min(score, 100),
    totalOriginal,
    totalEstimated,
    totalRatio: totalRatio.toFixed(2),
    analysis: analysis.length > 0 ? analysis : ['No major issues']
  };
}

async function runEstimationTest() {
  // Realistic but underestimated project export
  const projectData = {
    project: "E-commerce Mobile App Backend",
    status: "planning",
    tasks: [
      {
        id: "T001",
        name: "User Authentication System",
        description: "JWT-based auth with OAuth2 social logins",
        estimated_hours: 8,  // Underestimated
        priority: "high",
        dependencies: []
      },
      {
        id: "T002", 
        name: "Product Catalog API",
        description: "CRUD operations for products, categories, search, filtering",
        estimated_hours: 12, // Underestimated
        priority: "high",
        dependencies: ["T001"]
      },
      {
        id: "T003",
        name: "Shopping Cart & Checkout",
        description: "Cart management, payment processing, order creation",
        estimated_hours: 10, // Very underestimated
        priority: "high", 
        dependencies: ["T001", "T002"]
      },
      {
        id: "T004",
        name: "Order Management System", 
        description: "Order tracking, status updates, admin dashboard",
        estimated_hours: 15, // Slightly underestimated
        priority: "medium",
        dependencies: ["T003"]
      },
      {
        id: "T005",
        name: "Push Notifications Service",
        description: "FCM integration, notification templates, scheduling",
        estimated_hours: 6, // Underestimated
        priority: "medium",
        dependencies: ["T001"]
      },
      {
        id: "T006",
        name: "Database Design & Migrations",
        description: "PostgreSQL schema, relationships, indexes, migrations",
        estimated_hours: 4, // Very underestimated
        priority: "high",
        dependencies: []
      },
      {
        id: "T007",
        name: "API Testing & Documentation",
        description: "Unit tests, integration tests, Swagger docs",
        estimated_hours: 8, // Underestimated
        priority: "low",
        dependencies: ["T001", "T002", "T003", "T004"]
      }
    ]
  };
  
  const models = [
    '@cf/openai/gpt-oss-120b',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
    '@cf/meta/llama-3.1-8b-instruct'
  ];
  
  console.log('📊 ESTIMATION REALISM TEST');
  console.log('Testing which AI gives most realistic project estimates...\n');
  
  console.log('📋 ORIGINAL PROJECT (Deliberately Underestimated):');
  const originalTotal = projectData.tasks.reduce((sum, task) => sum + task.estimated_hours, 0);
  console.log(`Total Hours: ${originalTotal}h`);
  projectData.tasks.forEach(task => {
    console.log(`   ${task.id}: ${task.name} - ${task.estimated_hours}h`);
  });
  console.log('');
  
  const results = [];
  
  for (const model of models) {
    const modelName = model.split('/').pop();
    console.log(`🤖 Testing ${modelName}...`);
    
    const result = await testEstimationRealism(model, projectData);
    
    if (result?.success && result.isValid) {
      const realism = analyzeRealism(projectData, result.estimates, modelName);
      
      console.log(`   ⚡ Response: ${result.responseTime}ms`);
      console.log(`   📊 Realism Score: ${realism.score}/100`);
      console.log(`   📈 Total Adjustment: ${realism.totalOriginal}h → ${realism.totalEstimated}h (${realism.totalRatio}x)`);
      console.log(`   🔍 Issues: ${realism.analysis.join(', ')}`);
      
      results.push({
        model: modelName,
        ...result,
        realism
      });
    } else {
      console.log(`   ❌ Failed: ${result?.error || 'Invalid output'}`);
    }
    
    console.log('');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  if (results.length > 0) {
    console.log('🏆 REALISM RANKINGS:');
    console.log('='.repeat(60));
    
    // Sort by realism score
    results
      .sort((a, b) => b.realism.score - a.realism.score)
      .forEach((result, index) => {
        console.log(`${index + 1}. ${result.model}:`);
        console.log(`   Score: ${result.realism.score}/100`);
        console.log(`   Total: ${result.realism.totalOriginal}h → ${result.realism.totalEstimated}h`);
        console.log(`   Multiplier: ${result.realism.totalRatio}x`);
        console.log('');
      });
    
    const winner = results.reduce((best, current) => 
      current.realism.score > best.realism.score ? current : best
    );
    
    console.log(`👑 MOST REALISTIC ESTIMATOR: ${winner.model.toUpperCase()}`);
    console.log(`   Best understanding of real-world project complexity!`);
    
    // Show a few specific estimates from winner
    console.log('\n📋 WINNER\'S ESTIMATES:');
    if (winner.estimates?.tasks) {
      winner.estimates.tasks.slice(0, 4).forEach(task => {
        const original = projectData.tasks.find(t => t.id === task.id);
        console.log(`   ${task.id}: ${original.estimated_hours}h → ${task.estimated_hours}h`);
      });
    }
  }
}

runEstimationTest();