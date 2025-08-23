// Test 10 different models with robust response parsing
async function testModel(model, prompt) {
  try {
    const body = {
      model,
      temperature: 0.7,
      max_tokens: 100
    };

    // Use correct input format based on model
    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a helpful assistant.' },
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
      // Parse response based on model type
      let text = 'No response text found';
      let tokens = 0;
      
      if (model.includes('gpt-oss')) {
        // OSS models have complex output structure
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        if (messageOutput?.content?.[0]?.text) {
          text = messageOutput.content[0].text;
        }
        tokens = result.response?.usage?.total_tokens || 0;
      } else {
        // Most other models have simple response structure
        text = result.response?.response || result.response?.content || 'No response';
        tokens = result.response?.usage?.total_tokens || 0;
      }
      
      return {
        model,
        status: 'success',
        response: text.substring(0, 150),
        tokens
      };
    } else {
      return {
        model,
        status: 'error',
        error: result.error
      };
    }
  } catch (error) {
    return {
      model,
      status: 'error', 
      error: error.message
    };
  }
}

async function testAllModels() {
  const models = [
    '@cf/openai/gpt-oss-20b',
    '@cf/openai/gpt-oss-120b', 
    '@cf/meta/llama-3.1-8b-instruct',
    '@cf/meta/llama-3-8b-instruct',
    '@cf/mistralai/mistral-7b-instruct-v0.2',
    '@cf/google/gemma-7b-it',
    '@cf/deepseek-ai/deepseek-math-7b-instruct',
    '@cf/microsoft/phi-2',
    '@cf/qwen/qwen1.5-14b-chat',
    '@cf/meta/llama-2-7b-chat-fp16'
  ];
  
  const prompt = "What is an apple? Answer in exactly 2 sentences.";
  
  console.log('🚀 Testing 10 AI models...\n');
  
  const results = [];
  
  for (const model of models) {
    console.log(`Testing ${model}...`);
    const result = await testModel(model, prompt);
    results.push(result);
    
    if (result.status === 'success') {
      console.log(`✅ SUCCESS`);
      console.log(`   Response: ${result.response}...`);
      console.log(`   Tokens: ${result.tokens}`);
    } else {
      console.log(`❌ FAILED: ${result.error}`);
    }
    console.log('');
    
    // Brief delay between requests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log('=== FINAL SUMMARY ===');
  const successful = results.filter(r => r.status === 'success');
  console.log(`✅ Working: ${successful.length}/${results.length}`);
  console.log(`❌ Failed: ${results.length - successful.length}/${results.length}\n`);
  
  console.log('✅ WORKING MODELS:');
  successful.forEach(r => {
    console.log(`  ${r.model} (${r.tokens} tokens)`);
  });
  
  console.log('\n❌ FAILED MODELS:');  
  results.filter(r => r.status === 'error').forEach(r => {
    console.log(`  ${r.model} - ${r.error}`);
  });
}

testAllModels();