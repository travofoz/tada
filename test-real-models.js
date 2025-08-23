// Test 10 different AI models via the simple wrapper
const models = [
  '@cf/openai/gpt-oss-20b',
  '@cf/openai/gpt-oss-120b', 
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/meta/llama-3-8b-instruct',
  '@cf/mistralai/mistral-7b-instruct-v0.2',
  '@cf/google/gemma-7b-it',
  '@cf/qwen/qwen1.5-14b-chat',
  '@cf/meta/llama-2-7b-chat-fp16',
  '@cf/deepseek-ai/deepseek-math-7b-instruct',
  '@cf/microsoft/phi-2'
];

async function testModel(model) {
  try {
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'What is an apple? Answer in exactly 2 sentences.' }
        ],
        temperature: 0.7,
        max_tokens: 100
      })
    });
    
    const result = await response.json();
    
    if (response.ok) {
      return {
        model,
        status: 'success',
        response: result.response || result.content || JSON.stringify(result),
        usage: result.usage
      };
    } else {
      return {
        model,
        status: 'error',
        error: result.error || 'Unknown error'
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
  console.log('Testing 10 AI models with simple wrapper...\n');
  
  const results = [];
  
  for (const model of models) {
    console.log(`Testing ${model}...`);
    const result = await testModel(model);
    results.push(result);
    
    if (result.status === 'success') {
      console.log(`✅ SUCCESS`);
      console.log(`   Response: ${result.response?.substring(0, 150)}...`);
      if (result.usage) {
        console.log(`   Tokens: ${result.usage.total_tokens || 'unknown'}`);
      }
    } else {
      console.log(`❌ FAILED`);
      console.log(`   Error: ${result.error}`);
    }
    console.log('');
    
    // Brief delay between requests
    await new Promise(resolve => setTimeout(resolve, 1500));
  }
  
  console.log('=== SUMMARY ===');
  const successful = results.filter(r => r.status === 'success');
  console.log(`✅ Working models: ${successful.length}/${results.length}`);
  console.log(`❌ Failed models: ${results.length - successful.length}/${results.length}`);
  
  console.log('\n=== WORKING MODELS ===');
  successful.forEach(r => {
    console.log(`✅ ${r.model}`);
  });
  
  console.log('\n=== FAILED MODELS ===');  
  results.filter(r => r.status === 'error').forEach(r => {
    console.log(`❌ ${r.model} - ${r.error}`);
  });
}

testAllModels();