// Simple Meta-Prompting with DeepSeek Judge
async function createSimplePrompt(model) {
  // Much simpler meta-prompt with Polish notation schema
  const simpleMetaPrompt = `Create a prompt that makes AI generate JSON task lists for software projects.

Schema: project(string) hours(number) tasks[name(string) hours(number) priority(high|medium|low)]

Example: {"project":"Chat App","hours":80,"tasks":[{"name":"Setup database","hours":12,"priority":"high"}]}

Your prompt:`;

  try {
    const body = {
      model,
      temperature: 0.3,
      max_tokens: 200
    };

    if (model.includes('gpt-oss')) {
      body.input = simpleMetaPrompt;
    } else {
      body.messages = [
        { role: 'user', content: simpleMetaPrompt }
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
    console.error('Failed:', error);
  }
  
  return null;
}

async function testPrompt(prompt, testProject) {
  const fullPrompt = prompt.replace(/\[PROJECT\]/g, testProject).replace(/PROJECT_NAME/g, testProject);
  
  try {
    const startTime = Date.now();
    
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b', // Use same model for fair test
        input: fullPrompt,
        temperature: 0.2,
        max_tokens: 400
      })
    });
    
    const result = await response.json();
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      let text = messageOutput?.content?.[0]?.text || '';
      
      // Clean up
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Find JSON
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        text = jsonMatch[0];
      }
      
      // Test validity
      let isValid = false;
      let taskCount = 0;
      
      try {
        const parsed = JSON.parse(text);
        isValid = true;
        taskCount = parsed.tasks?.length || 0;
      } catch (e) {
        isValid = false;
      }
      
      return {
        success: true,
        responseTime,
        isValid,
        taskCount,
        output: text.substring(0, 300) + '...'
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
  
  return null;
}

async function askDeepSeekJudge(humanResult, aiResult, round) {
  const judgePrompt = `You are a prompt engineering judge. Compare these two JSON task generation results:

ROUND ${round} RESULTS:
Human Prompt Result: ${humanResult.isValid ? 'VALID' : 'INVALID'} JSON, ${humanResult.taskCount} tasks, ${humanResult.responseTime}ms
AI Prompt Result: ${aiResult.isValid ? 'VALID' : 'INVALID'} JSON, ${aiResult.taskCount} tasks, ${aiResult.responseTime}ms

WHICH IS BETTER? Reply with just: "HUMAN" or "AI" and one sentence why.`;

  try {
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/deepseek-ai/deepseek-math-7b-instruct',
        messages: [
          { role: 'user', content: judgePrompt }
        ],
        temperature: 0.1,
        max_tokens: 50
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const judgment = result.response?.response || result.response?.content || '';
      return judgment.trim();
    }
  } catch (error) {
    return 'JUDGE ERROR';
  }
  
  return null;
}

async function runSimpleTest() {
  console.log('🔥 SIMPLE META-PROMPT TEST WITH DEEPSEEK JUDGE');
  console.log('Running 3 rounds...\n');
  
  // My simple human prompt
  const humanPrompt = `Create JSON task breakdown for "[PROJECT]".
  
Output format: {"project":"[PROJECT]","hours":90,"tasks":[{"name":"Task name","hours":15,"priority":"high"}]}

Generate 6 realistic tasks. Output only JSON.`;

  const testProjects = [
    "Video Streaming Platform",
    "E-commerce Mobile App", 
    "AI Code Assistant"
  ];
  
  const judgments = [];
  
  for (let round = 1; round <= 3; round++) {
    const project = testProjects[round - 1];
    console.log(`🎯 ROUND ${round}: ${project}`);
    
    // Get AI-created prompt
    console.log('   Creating AI prompt...');
    const aiPrompt = await createSimplePrompt('@cf/openai/gpt-oss-120b');
    
    if (!aiPrompt) {
      console.log('   ❌ Failed to create AI prompt');
      continue;
    }
    
    console.log(`   ✅ AI created prompt (${aiPrompt.length} chars)`);
    
    // Test both prompts
    console.log('   Testing human prompt...');
    const humanResult = await testPrompt(humanPrompt, project);
    
    console.log('   Testing AI prompt...');  
    const aiResult = await testPrompt(aiPrompt, project);
    
    if (humanResult?.success && aiResult?.success) {
      console.log(`   📊 Human: ${humanResult.isValid ? '✅' : '❌'} ${humanResult.taskCount} tasks, ${humanResult.responseTime}ms`);
      console.log(`   📊 AI:    ${aiResult.isValid ? '✅' : '❌'} ${aiResult.taskCount} tasks, ${aiResult.responseTime}ms`);
      
      // Get DeepSeek's judgment
      console.log('   🤖 Asking DeepSeek to judge...');
      const judgment = await askDeepSeekJudge(humanResult, aiResult, round);
      console.log(`   ⚖️  DeepSeek says: ${judgment}\n`);
      
      judgments.push({
        round,
        project,
        humanValid: humanResult.isValid,
        aiValid: aiResult.isValid,
        humanTasks: humanResult.taskCount,
        aiTasks: aiResult.taskCount,
        humanTime: humanResult.responseTime,
        aiTime: aiResult.responseTime,
        judgment
      });
    } else {
      console.log('   ❌ One or both tests failed\n');
    }
    
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  // Final analysis
  console.log('🏆 FINAL RESULTS:');
  console.log('='.repeat(50));
  
  const humanWins = judgments.filter(j => j.judgment.toLowerCase().includes('human')).length;
  const aiWins = judgments.filter(j => j.judgment.toLowerCase().includes('ai')).length;
  
  console.log(`Human Wins: ${humanWins}/3`);
  console.log(`AI Wins: ${aiWins}/3`);
  
  if (humanWins > aiWins) {
    console.log('\n🎉 HUMAN PROMPT ENGINEERING WINS!');
  } else if (aiWins > humanWins) {
    console.log('\n🤖 AI META-PROMPTING WINS!');
  } else {
    console.log('\n🤝 IT\'S A TIE!');
  }
  
  console.log('\n📋 ROUND DETAILS:');
  judgments.forEach(j => {
    console.log(`Round ${j.round} (${j.project}): ${j.judgment}`);
  });
  
  // Stats
  const validHuman = judgments.filter(j => j.humanValid).length;
  const validAI = judgments.filter(j => j.aiValid).length;
  
  console.log('\n📊 TECHNICAL STATS:');
  console.log(`Valid JSON - Human: ${validHuman}/3, AI: ${validAI}/3`);
  
  const avgHumanTime = judgments.reduce((sum, j) => sum + j.humanTime, 0) / judgments.length;
  const avgAITime = judgments.reduce((sum, j) => sum + j.aiTime, 0) / judgments.length;
  
  console.log(`Avg Speed - Human: ${Math.round(avgHumanTime)}ms, AI: ${Math.round(avgAITime)}ms`);
}

runSimpleTest();