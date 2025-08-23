// Quick AI Model Shootout - Best Models Only
async function testModel(model) {
  const prompt = `Create a task breakdown for building a "E-commerce Mobile App Backend" API.

Return ONLY valid JSON with this structure:
{
  "project": "E-commerce Mobile App Backend",  
  "totalHours": 80,
  "tasks": [
    {
      "name": "User Authentication API",
      "hours": 12,
      "priority": "high",
      "type": "backend"
    }
  ]
}

Generate exactly 6 realistic tasks with time estimates.`;

  try {
    const body = {
      model,
      temperature: 0.2,
      max_tokens: 600
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a senior developer. Output ONLY valid JSON, no other text.' },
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
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      // Test JSON validity
      let isValid = false;
      let taskCount = 0;
      let totalHours = 0;
      
      try {
        const parsed = JSON.parse(text);
        isValid = true;
        taskCount = parsed.tasks?.length || 0;
        totalHours = parsed.totalHours || 0;
      } catch (e) {
        isValid = false;
      }
      
      return {
        model: model.split('/').pop(), // Short name
        status: '✅',
        time: responseTime + 'ms',
        valid: isValid ? '✅' : '❌',
        tasks: taskCount,
        hours: totalHours,
        tokens: result.response?.usage?.total_tokens || 0,
        preview: text.substring(0, 120) + '...'
      };
    } else {
      return { 
        model: model.split('/').pop(),
        status: '❌',
        error: result.error?.substring(0, 50) || 'Unknown error'
      };
    }
  } catch (error) {
    return { 
      model: model.split('/').pop(),
      status: '❌', 
      error: error.message?.substring(0, 50) || 'Request failed'
    };
  }
}

async function quickShootout() {
  const models = [
    '@cf/mistralai/mistral-small-3.1-24b-instruct', // New Mistral
    '@cf/openai/gpt-oss-20b',                      // OSS 20B
    '@cf/openai/gpt-oss-120b',                     // OSS 120B  
    '@cf/meta/llama-3.1-8b-instruct',              // Llama 3.1
    '@cf/deepseek-ai/deepseek-math-7b-instruct'    // DeepSeek
  ];
  
  console.log('🔥 QUICK AI MODEL SHOOTOUT');
  console.log('Task: Generate JSON task breakdown for E-commerce API\n');
  
  console.log('Model                    Status  Time      Valid Tasks Hours Tokens Preview');
  console.log('─'.repeat(90));
  
  for (const model of models) {
    const result = await testModel(model);
    
    if (result.status === '✅') {
      const modelName = result.model.padEnd(24);
      const time = result.time.padEnd(9);
      const tasks = result.tasks.toString().padEnd(5);
      const hours = result.hours.toString().padEnd(5);
      const tokens = result.tokens.toString().padEnd(6);
      
      console.log(`${modelName} ${result.status}     ${time} ${result.valid}     ${tasks} ${hours} ${tokens} ${result.preview}`);
    } else {
      console.log(`${result.model.padEnd(24)} ${result.status}     ERROR: ${result.error}`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log('\n🏆 Winner gets integrated into the TADA dashboard!');
}

quickShootout();