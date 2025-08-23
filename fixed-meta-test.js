// Fixed Meta-Prompting - Much Simpler
async function createSimplePrompt() {
  // Schema enforcement meta-prompt
  const metaPrompt = `Write a prompt that enforces a JSON schema for software project task lists.

Your job: Make AI follow this schema exactly.
Schema: {"tasks":[{"name":string,"hours":number}]}

Keep prompt under 30 words.`;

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
        temperature: 0.3,
        max_tokens: 100
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      const aiPrompt = messageOutput?.content?.[0]?.text || '';
      
      return aiPrompt.trim();
    }
  } catch (error) {
    console.error('Meta-prompt failed:', error);
  }
  
  return null;
}

async function testPrompt(prompt, testProject) {
  const fullPrompt = prompt.replace(/PROJECT/g, testProject).replace(/\[project\]/g, testProject);
  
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
        input: fullPrompt + ' for ' + testProject,
        temperature: 0.2,
        max_tokens: 300
      })
    });
    
    const result = await response.json();
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      let text = messageOutput?.content?.[0]?.text || '';
      
      // Try to extract JSON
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
        rawOutput: text.substring(0, 200)
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
  
  return { success: false, error: 'Unknown failure' };
}

async function quickTest() {
  console.log('🔧 FIXED META-PROMPT TEST');
  console.log('Simpler approach...\n');
  
  // My simple prompt
  const humanPrompt = `Create JSON task list. Format: {"tasks":[{"name":"task","hours":10}]}`;
  
  console.log('👨‍💻 Human prompt:', humanPrompt);
  
  // Get AI prompt
  console.log('\n🤖 Getting AI-created prompt...');
  const aiPrompt = await createSimplePrompt();
  
  if (!aiPrompt) {
    console.log('❌ Failed to get AI prompt');
    return;
  }
  
  console.log('🤖 AI prompt:', aiPrompt);
  
  const testProject = 'Chat App';
  
  console.log(`\n🎯 Testing both on: ${testProject}`);
  
  // Test human prompt
  console.log('\n📊 Testing human prompt...');
  const humanResult = await testPrompt(humanPrompt, testProject);
  
  if (humanResult.success) {
    console.log(`   ✅ Valid: ${humanResult.isValid}, Tasks: ${humanResult.taskCount}, Time: ${humanResult.responseTime}ms`);
    console.log(`   Output: ${humanResult.rawOutput}...`);
  } else {
    console.log(`   ❌ Failed: ${humanResult.error}`);
  }
  
  // Test AI prompt  
  console.log('\n📊 Testing AI prompt...');
  const aiResult = await testPrompt(aiPrompt, testProject);
  
  if (aiResult.success) {
    console.log(`   ✅ Valid: ${aiResult.isValid}, Tasks: ${aiResult.taskCount}, Time: ${aiResult.responseTime}ms`);
    console.log(`   Output: ${aiResult.rawOutput}...`);
  } else {
    console.log(`   ❌ Failed: ${aiResult.error}`);
  }
  
  // Simple comparison
  console.log('\n🏆 RESULTS:');
  if (humanResult.success && aiResult.success) {
    if (humanResult.isValid && !aiResult.isValid) {
      console.log('👨‍💻 HUMAN WINS - Only human prompt generated valid JSON!');
    } else if (!humanResult.isValid && aiResult.isValid) {
      console.log('🤖 AI WINS - Only AI prompt generated valid JSON!');
    } else if (humanResult.isValid && aiResult.isValid) {
      const winner = humanResult.responseTime < aiResult.responseTime ? 'HUMAN (faster)' : 'AI (faster)';
      console.log(`🤝 BOTH WORK - Winner: ${winner}`);
    } else {
      console.log('❌ BOTH FAILED');
    }
  } else {
    console.log('❌ Test incomplete');
  }
}

quickTest();