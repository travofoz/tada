// Test 10 different AI models via the deployed worker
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

const testPrompt = "What is an apple? Answer in exactly 2 sentences.";

async function testModel(model) {
  try {
    const response = await fetch('https://tada-ai-estimator.travis-522.workers.dev/chatbot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: testPrompt,
        model: model  // Try passing model override
      })
    });
    
    const result = await response.json();
    return {
      model,
      status: 'success',
      response: result.response,
      actualModel: result.model || 'unknown'
    };
  } catch (error) {
    return {
      model,
      status: 'error', 
      error: error.message
    };
  }
}

async function testAllModels() {
  console.log('Testing 10 AI models...\n');
  
  for (const model of models) {
    console.log(`Testing ${model}...`);
    const result = await testModel(model);
    
    if (result.status === 'success') {
      console.log(`✅ ${model}`);
      console.log(`   Response: ${result.response?.substring(0, 100)}...`);
      console.log(`   Actual model used: ${result.actualModel}\n`);
    } else {
      console.log(`❌ ${model}`);
      console.log(`   Error: ${result.error}\n`);
    }
    
    // Brief delay between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

testAllModels();