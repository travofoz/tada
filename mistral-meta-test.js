// Meta-Prompting Test: Mistral vs GPT-OSS 120B (JSON + XML)
async function askModelToCreatePrompt(model, format) {
  const metaPromptRequest = `You are a prompt engineer. Create the BEST possible prompt to get an AI model to generate a ${format.toUpperCase()} task breakdown for any software project.

The prompt should:
1. Ensure valid ${format.toUpperCase()} output (no markdown, no explanations)  
2. Generate realistic development tasks with time estimates
3. Include task priorities and skill requirements
4. Work reliably across different AI models

Return ONLY the optimized prompt text, nothing else.`;

  try {
    const body = {
      model,
      temperature: 0.3,
      max_tokens: 500
    };

    if (model.includes('gpt-oss')) {
      body.input = metaPromptRequest;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a prompt engineering expert. Be concise and practical.' },
        { role: 'user', content: metaPromptRequest }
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
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      return text.trim();
    }
  } catch (error) {
    console.error('Failed to get model-created prompt:', error);
  }
  
  return null;
}

async function testPrompt(prompt, promptName, testProject, format, executorModel) {
  const fullPrompt = prompt.replace(/\[PROJECT\]/g, testProject).replace(/PROJECT_NAME/g, testProject);
  
  try {
    const startTime = Date.now();
    
    const body = {
      model: executorModel,
      temperature: 0.2,
      max_tokens: 600
    };

    if (executorModel.includes('gpt-oss')) {
      body.input = fullPrompt;
    } else {
      body.messages = [
        { role: 'system', content: `Output ONLY valid ${format.toUpperCase()}, no other text.` },
        { role: 'user', content: fullPrompt }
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
      
      if (executorModel.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      // Clean up markdown
      text = text.replace(/```json\n?/g, '').replace(/```xml\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Test validity
      let isValid = false;
      let taskCount = 0;
      let totalHours = 0;
      
      if (format === 'json') {
        try {
          const parsed = JSON.parse(text);
          isValid = true;
          taskCount = parsed.tasks?.length || 0;
          totalHours = parsed.hours || parsed.totalHours || 0;
        } catch (e) {
          isValid = false;
        }
      } else { // XML
        if (text.includes('<project') && text.includes('</project>')) {
          isValid = true;
          taskCount = (text.match(/<task/g) || []).length;
          const hoursMatch = text.match(/totalHours="(\d+)"/);
          totalHours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
        }
      }
      
      return {
        promptName,
        executorModel: executorModel.split('/').pop(),
        format,
        success: true,
        responseTime,
        isValid,
        taskCount,
        totalHours,
        outputLength: text.length,
        output: text.substring(0, 200) + '...'
      };
    }
  } catch (error) {
    return {
      promptName,
      executorModel: executorModel.split('/').pop(),
      format,
      success: false,
      error: error.message
    };
  }
  
  return null;
}

async function runFullMetaTest() {
  const models = [
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
    '@cf/openai/gpt-oss-120b'
  ];
  
  const formats = ['json', 'xml'];
  const testProject = "Real-time Trading Dashboard";
  
  console.log('🚀 FULL META-PROMPTING BATTLE: Mistral vs GPT-OSS 120B');
  console.log(`Testing on: "${testProject}"\n`);
  
  // My baseline prompts
  const myPrompts = {
    json: `Create a JSON task breakdown for building "[PROJECT]".

REQUIREMENTS:
- Output ONLY valid JSON, no markdown, no explanations
- Generate 6-8 realistic development tasks  
- Include time estimates (5-30 hours per task)
- Add priorities and skill requirements

Format: {"project":"[PROJECT]","hours":120,"tasks":[{"name":"Task Name","hours":20,"priority":"high","type":"backend","skills":["Node.js"]}]}

Start with { and end with }`,

    xml: `Create an XML task breakdown for building "[PROJECT]".

REQUIREMENTS:
- Output ONLY valid XML, no markdown, no explanations
- Generate 6-8 realistic development tasks
- Include time estimates and priorities

Format:
<project name="[PROJECT]" totalHours="120">
  <task id="1" priority="high" hours="20" type="backend">
    <name>Task Name</name>
    <skills>Node.js,React</skills>
  </task>
</project>

Start with <project and end with </project>`
  };
  
  const results = [];
  
  for (const format of formats) {
    console.log(`\n🎯 TESTING ${format.toUpperCase()} FORMAT:`);
    console.log('='.repeat(60));
    
    for (const model of models) {
      const modelName = model.split('/').pop();
      
      console.log(`\n📝 Step 1: ${modelName} creates ${format.toUpperCase()} prompt...`);
      
      const aiCreatedPrompt = await askModelToCreatePrompt(model, format);
      
      if (!aiCreatedPrompt) {
        console.log(`❌ Failed to get ${modelName}-created prompt`);
        continue;
      }
      
      console.log(`✅ ${modelName} created prompt (${aiCreatedPrompt.length} chars)`);
      
      // Test both AI-created prompt and my prompt with both models
      for (const executorModel of models) {
        const executorName = executorModel.split('/').pop();
        
        console.log(`\n🔬 Testing prompts with ${executorName}...`);
        
        // Test AI-created prompt
        const aiResult = await testPrompt(
          aiCreatedPrompt, 
          `${modelName}-Created`, 
          testProject, 
          format, 
          executorModel
        );
        
        // Test my prompt
        const myResult = await testPrompt(
          myPrompts[format], 
          "Human", 
          testProject, 
          format, 
          executorModel
        );
        
        results.push(aiResult, myResult);
        
        if (aiResult?.success && myResult?.success) {
          console.log(`   ${modelName}-Created: ${aiResult.isValid ? '✅' : '❌'} ${aiResult.taskCount} tasks, ${aiResult.responseTime}ms`);
          console.log(`   Human Prompt:   ${myResult.isValid ? '✅' : '❌'} ${myResult.taskCount} tasks, ${myResult.responseTime}ms`);
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  
  // Analysis
  console.log('\n🏆 FINAL ANALYSIS:');
  console.log('='.repeat(80));
  
  const successful = results.filter(r => r.success && r.isValid);
  
  console.log(`\nValid outputs: ${successful.length}/${results.length}`);
  
  // Group by format and prompt creator
  const grouped = {
    json: { human: [], mistralCreated: [], gptCreated: [] },
    xml: { human: [], mistralCreated: [], gptCreated: [] }
  };
  
  successful.forEach(result => {
    if (result.promptName.includes('mistral')) {
      grouped[result.format].mistralCreated.push(result);
    } else if (result.promptName.includes('Human')) {
      grouped[result.format].human.push(result);
    } else {
      grouped[result.format].gptCreated.push(result);
    }
  });
  
  ['json', 'xml'].forEach(format => {
    console.log(`\n📊 ${format.toUpperCase()} RESULTS:`);
    
    ['human', 'mistralCreated', 'gptCreated'].forEach(promptType => {
      const results = grouped[format][promptType];
      if (results.length > 0) {
        const avgTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;
        const avgTasks = results.reduce((sum, r) => sum + r.taskCount, 0) / results.length;
        
        console.log(`   ${promptType.padEnd(15)}: ${results.length} valid, avg ${Math.round(avgTime)}ms, ${avgTasks.toFixed(1)} tasks`);
      }
    });
  });
  
  // Speed champions
  const fastest = successful.sort((a, b) => a.responseTime - b.responseTime).slice(0, 3);
  console.log('\n🏃‍♂️ SPEED CHAMPIONS:');
  fastest.forEach((result, i) => {
    console.log(`   ${i + 1}. ${result.promptName} + ${result.executorModel} (${result.format}): ${result.responseTime}ms`);
  });
  
  // Quality champions (most tasks generated)
  const mostTasks = successful.sort((a, b) => b.taskCount - a.taskCount).slice(0, 3);
  console.log('\n🎯 MOST COMPREHENSIVE:');
  mostTasks.forEach((result, i) => {
    console.log(`   ${i + 1}. ${result.promptName} + ${result.executorModel} (${result.format}): ${result.taskCount} tasks`);
  });
}

runFullMetaTest();