// AI Model Shootout - Task List Generation Performance Test
async function testTaskListGeneration(model, format = 'json') {
  const prompt = format === 'json' ? 
    `Create a detailed task list for building a "Social Media Management Dashboard" web application.
    
OUTPUT REQUIREMENTS: Return valid JSON only, no other text.

Expected JSON structure:
{
  "project": "Social Media Management Dashboard",
  "totalEstimatedHours": 120,
  "tasks": [
    {
      "id": 1,
      "name": "User Authentication System",
      "description": "JWT-based auth with social logins",
      "category": "backend",
      "priority": "high",
      "estimatedHours": 16,
      "dependencies": [],
      "skills": ["Node.js", "JWT", "OAuth2"]
    }
  ]
}

Generate at least 8 realistic development tasks with accurate time estimates.` :

    `Create a detailed task list for building a "Social Media Management Dashboard" web application.
    
OUTPUT REQUIREMENTS: Return valid XML only, no other text.

Expected XML structure:
<project name="Social Media Management Dashboard" totalHours="120">
  <task id="1" priority="high" hours="16">
    <name>User Authentication System</name>
    <description>JWT-based auth with social logins</description>
    <category>backend</category>
    <dependencies></dependencies>
    <skills>Node.js,JWT,OAuth2</skills>
  </task>
</project>

Generate at least 8 realistic development tasks with accurate time estimates.`;

  try {
    const body = {
      model,
      temperature: 0.1, // Very low for consistent structured output
      max_tokens: 800
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: `You are a senior project manager. Output ONLY valid ${format.toUpperCase()}, no other text.` },
        { role: 'user', content: prompt }
      ];
    }

    const startTime = Date.now();
    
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
        text = messageOutput?.content?.[0]?.text || 'No response';
      } else {
        text = result.response?.response || result.response?.content || 'No response';
      }
      
      // Test if output is valid JSON/XML
      let isValid = false;
      let parsedData = null;
      let taskCount = 0;
      let totalHours = 0;
      
      try {
        if (format === 'json') {
          parsedData = JSON.parse(text);
          isValid = true;
          taskCount = parsedData.tasks?.length || 0;
          totalHours = parsedData.totalEstimatedHours || 0;
        } else {
          // Basic XML validation
          if (text.includes('<project') && text.includes('</project>')) {
            isValid = true;
            taskCount = (text.match(/<task/g) || []).length;
            const hoursMatch = text.match(/totalHours="(\d+)"/);
            totalHours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
          }
        }
      } catch (e) {
        isValid = false;
      }
      
      return {
        model,
        format,
        status: 'success',
        responseTime,
        isValidFormat: isValid,
        taskCount,
        totalHours,
        outputLength: text.length,
        preview: text.substring(0, 200) + '...',
        tokens: result.response?.usage?.total_tokens || 0
      };
    } else {
      return { 
        model, 
        format,
        status: 'error', 
        error: result.error,
        responseTime
      };
    }
  } catch (error) {
    return { 
      model, 
      format,
      status: 'error', 
      error: error.message,
      responseTime: 0
    };
  }
}

async function runModelShootout() {
  const models = [
    '@cf/openai/gpt-oss-20b',
    '@cf/openai/gpt-oss-120b', 
    '@cf/meta/llama-3.1-8b-instruct',
    '@cf/meta/llama-3-8b-instruct',
    '@cf/deepseek-ai/deepseek-math-7b-instruct',
    '@cf/microsoft/phi-2'
  ];
  
  const formats = ['json', 'xml'];
  
  console.log('🔥 AI MODEL SHOOTOUT: Task List Generation');
  console.log('Testing structured output generation (JSON/XML)\n');
  
  const results = [];
  
  for (const format of formats) {
    console.log(`\n🎯 TESTING ${format.toUpperCase()} OUTPUT:`);
    console.log('='.repeat(50));
    
    for (const model of models) {
      console.log(`\n🤖 ${model}:`);
      const result = await testTaskListGeneration(model, format);
      results.push(result);
      
      if (result.status === 'success') {
        console.log(`   ✅ Response Time: ${result.responseTime}ms`);
        console.log(`   📊 Valid Format: ${result.isValidFormat ? '✅' : '❌'}`);
        console.log(`   📋 Tasks Generated: ${result.taskCount}`);
        console.log(`   ⏱️  Total Hours Estimated: ${result.totalHours}`);
        console.log(`   💭 Output Length: ${result.outputLength} chars`);
        console.log(`   🎯 Tokens: ${result.tokens}`);
        console.log(`   👀 Preview: ${result.preview}`);
      } else {
        console.log(`   ❌ FAILED: ${result.error}`);
      }
      
      // Delay between requests
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
  
  // Performance Analysis
  console.log('\n\n🏆 SHOOTOUT RESULTS:');
  console.log('='.repeat(80));
  
  const successful = results.filter(r => r.status === 'success');
  const validOutputs = successful.filter(r => r.isValidFormat);
  
  console.log(`\n📊 OVERALL STATS:`);
  console.log(`   Total Tests: ${results.length}`);
  console.log(`   Successful: ${successful.length}/${results.length} (${Math.round(successful.length/results.length*100)}%)`);
  console.log(`   Valid Format: ${validOutputs.length}/${successful.length} (${Math.round(validOutputs.length/successful.length*100)}%)`);
  
  console.log(`\n🥇 BEST PERFORMERS (Valid Structured Output):`);
  validOutputs
    .sort((a, b) => b.taskCount - a.taskCount || a.responseTime - b.responseTime)
    .forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.model} (${result.format.toUpperCase()})`);
      console.log(`      Tasks: ${result.taskCount}, Hours: ${result.totalHours}, Time: ${result.responseTime}ms`);
    });
  
  console.log(`\n🚀 FASTEST MODELS:`);
  successful
    .sort((a, b) => a.responseTime - b.responseTime)
    .slice(0, 3)
    .forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.model}: ${result.responseTime}ms`);
    });
  
  console.log(`\n🎯 MOST COMPREHENSIVE (Most Tasks):`);
  validOutputs
    .sort((a, b) => b.taskCount - a.taskCount)
    .slice(0, 3)
    .forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.model}: ${result.taskCount} tasks (${result.format.toUpperCase()})`);
    });
}

runModelShootout();