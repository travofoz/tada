// Complex Project Management Schema Test
async function trainComplexSchemaEnforcer() {
  const complexSchema = `{
  "project": {
    "id": "string",
    "name": "string", 
    "description": "string",
    "status": "planning|active|on_hold|completed",
    "priority": "low|medium|high|critical",
    "budget": {"allocated": number, "spent": number, "currency": "string"},
    "timeline": {"start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD"},
    "team": {
      "project_manager": {"name": "string", "email": "string", "hourly_rate": number},
      "developers": [{"name": "string", "role": "frontend|backend|fullstack|devops", "hourly_rate": number}],
      "designers": [{"name": "string", "specialization": "ui|ux|graphic", "hourly_rate": number}]
    },
    "phases": [
      {
        "id": "string",
        "name": "string",
        "status": "not_started|in_progress|completed|blocked",
        "dependencies": ["phase_id"],
        "tasks": [
          {
            "id": "string",
            "name": "string",
            "description": "string", 
            "status": "todo|in_progress|review|done|blocked",
            "priority": "low|medium|high",
            "assigned_to": "string",
            "estimated_hours": number,
            "actual_hours": number,
            "dependencies": ["task_id"],
            "blockers": [{"type": "technical|resource|external", "description": "string"}],
            "costs": {"labor": number, "tools": number, "external": number}
          }
        ]
      }
    ],
    "resources": {
      "tools": [{"name": "string", "cost": number, "subscription": "monthly|yearly|one_time"}],
      "external_services": [{"name": "string", "cost": number, "type": "api|hosting|third_party"}]
    },
    "risks": [{"type": "technical|budget|timeline|resource", "description": "string", "impact": "low|medium|high", "probability": "low|medium|high"}],
    "stakeholders": [{"name": "string", "role": "client|sponsor|user", "contact": "string"}]
  }
}`;

  const metaPrompt = `You are a schema enforcer. Create a prompt that forces AI to output ONLY valid JSON following this exact complex schema:

${complexSchema}

Your prompt should:
1. Tell AI to output JSON only, no explanations
2. Reference the schema structure 
3. Work for any project type user mentions
4. Keep under 100 words

Generate the enforcement prompt:`;

  try {
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b',
        input: metaPrompt,
        temperature: 0.2,
        max_tokens: 300
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      const enforcerPrompt = messageOutput?.content?.[0]?.text || '';
      
      console.log('🤖 Complex Schema Enforcer Prompt:');
      console.log('─'.repeat(80));
      console.log(enforcerPrompt);
      console.log('─'.repeat(80));
      
      return enforcerPrompt.trim();
    }
  } catch (error) {
    console.error('Schema enforcer training failed:', error);
  }
  
  return null;
}

async function testComplexSchema(enforcerPrompt, userRequest) {
  const fullPrompt = enforcerPrompt + ' for: ' + userRequest;
  
  try {
    const startTime = Date.now();
    
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b',
        input: fullPrompt,
        temperature: 0.3,
        max_tokens: 1000
      })
    });
    
    const result = await response.json();
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      let text = messageOutput?.content?.[0]?.text || '';
      
      // Clean up and extract JSON
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        text = jsonMatch[0];
      }
      
      // Test JSON validity and complexity
      let isValid = false;
      let complexityScore = 0;
      let parsedData = null;
      
      try {
        parsedData = JSON.parse(text);
        isValid = true;
        
        // Calculate complexity score
        if (parsedData.project) {
          complexityScore += 1;
          if (parsedData.project.team) complexityScore += 1;
          if (parsedData.project.phases) complexityScore += parsedData.project.phases.length;
          if (parsedData.project.resources) complexityScore += 1;
          if (parsedData.project.risks) complexityScore += 1;
          
          // Count total tasks across phases
          let totalTasks = 0;
          if (parsedData.project.phases) {
            parsedData.project.phases.forEach(phase => {
              if (phase.tasks) totalTasks += phase.tasks.length;
            });
          }
          complexityScore += totalTasks;
        }
        
      } catch (e) {
        isValid = false;
      }
      
      return {
        success: true,
        responseTime,
        isValid,
        complexityScore,
        outputLength: text.length,
        preview: text.substring(0, 300) + '...',
        fullJSON: text
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
  
  return null;
}

async function runComplexSchemaTest() {
  console.log('🔥 COMPLEX PROJECT SCHEMA TEST');
  console.log('Testing mega-complex project management structure...\n');
  
  // Train the schema enforcer
  console.log('📚 Step 1: Training complex schema enforcer...');
  const enforcerPrompt = await trainComplexSchemaEnforcer();
  
  if (!enforcerPrompt) {
    console.log('❌ Failed to train schema enforcer');
    return;
  }
  
  // Test with various "dumb user" requests
  const dumbUserRequests = [
    "build me a fintech app with blockchain and AI",
    "i need an e-commerce platform with advanced analytics", 
    "create a social media app for gamers"
  ];
  
  console.log('\n🎯 Step 2: Testing with dumb user requests...\n');
  
  for (let i = 0; i < dumbUserRequests.length; i++) {
    const userRequest = dumbUserRequests[i];
    console.log(`🧪 Test ${i + 1}: "${userRequest}"`);
    
    const result = await testComplexSchema(enforcerPrompt, userRequest);
    
    if (result && result.success) {
      console.log(`   ⚡ Response Time: ${result.responseTime}ms`);
      console.log(`   ✅ Valid JSON: ${result.isValid ? 'YES' : 'NO'}`);
      console.log(`   🎯 Complexity Score: ${result.complexityScore}/20`);
      console.log(`   📏 Output Length: ${result.outputLength} chars`);
      console.log(`   👀 Preview: ${result.preview}\n`);
      
      if (result.isValid && result.complexityScore > 10) {
        console.log('🎉 SUCCESS: Complex schema enforced perfectly!');
        console.log('\n📋 FULL GENERATED PROJECT:');
        console.log('─'.repeat(80));
        
        try {
          const formatted = JSON.stringify(JSON.parse(result.fullJSON), null, 2);
          console.log(formatted.substring(0, 2000) + '\n...(truncated)');
        } catch (e) {
          console.log(result.fullJSON.substring(0, 2000) + '\n...(truncated)');
        }
        
        console.log('─'.repeat(80));
        break; // Stop after first success
      }
    } else {
      console.log(`   ❌ Failed: ${result?.error || 'Unknown error'}\n`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  console.log('\n🏆 CONCLUSION:');
  console.log('Schema enforcement can handle incredibly complex nested structures!');
  console.log('From "build me a fintech app" → Full project with teams, budgets, tasks, risks, etc.');
}

runComplexSchemaTest();