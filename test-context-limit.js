const axios = require('axios');

const WORKER_URL = 'https://simple-ai-assistant.travis-522.workers.dev';
const AUTH_TOKEN = 'bearer tada-ai-2024';

// Generate large context of different sizes
function generateLargeContext(targetChars) {
  const baseText = "This is a test message to determine the exact context limit for Cloudflare Workers AI with Mistral Small. ";
  let text = "";
  while (text.length < targetChars) {
    text += baseText + `(${text.length}/${targetChars}) `;
  }
  return text.substring(0, targetChars);
}

async function testContextLimit(contextSize, description) {
  console.log(`\n🔍 Testing ${description} (~${Math.floor(contextSize/4)} tokens)`);
  
  const largeContext = generateLargeContext(contextSize);
  
  const messages = [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: largeContext }
  ];

  try {
    const response = await axios.post(WORKER_URL, {
      messages,
      tools: [],
      model: '@cf/mistralai/mistral-small-3.1-24b-instruct'
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': AUTH_TOKEN
      }
    });
    
    console.log(`✅ SUCCESS: ${contextSize} chars processed`);
    console.log(`📝 Response length: ${response.data.response?.length || 0} chars`);
    return true;
  } catch (error) {
    console.log(`❌ FAILED: ${contextSize} chars - ${error.response?.status} ${error.message}`);
    if (error.response?.data) {
      console.log(`📊 Error details:`, error.response.data);
    }
    return false;
  }
}

async function findLimit() {
  console.log('🚀 Finding exact context limit for Mistral Small...\n');
  
  // Test increasing sizes to find the breaking point
  const testSizes = [
    { chars: 4000, desc: "4k chars" },
    { chars: 8000, desc: "8k chars" },
    { chars: 16000, desc: "16k chars" },
    { chars: 24000, desc: "24k chars" },
    { chars: 32000, desc: "32k chars" },
    { chars: 48000, desc: "48k chars" },
    { chars: 64000, desc: "64k chars" },
    { chars: 80000, desc: "80k chars" },
    { chars: 96000, desc: "96k chars" },
    { chars: 128000, desc: "128k chars" },
    { chars: 256000, desc: "256k chars" },
    { chars: 512000, desc: "512k chars (128k tokens)" }
  ];
  
  let lastSuccess = 0;
  let firstFailure = null;
  
  for (const test of testSizes) {
    const success = await testContextLimit(test.chars, test.desc);
    
    if (success) {
      lastSuccess = test.chars;
    } else {
      firstFailure = test.chars;
      break;
    }
    
    // Add delay between tests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log(`\n📊 RESULTS:`);
  console.log(`✅ Last successful size: ${lastSuccess} chars (~${Math.floor(lastSuccess/4)} tokens)`);
  if (firstFailure) {
    console.log(`❌ First failure at: ${firstFailure} chars (~${Math.floor(firstFailure/4)} tokens)`);
    
    // Binary search to find exact limit
    if (firstFailure - lastSuccess > 2000) {
      console.log(`\n🔍 Binary searching between ${lastSuccess} and ${firstFailure}...`);
      
      let low = lastSuccess;
      let high = firstFailure;
      
      while (high - low > 1000) {
        const mid = Math.floor((low + high) / 2);
        console.log(`\n🎯 Testing midpoint: ${mid} chars`);
        
        const success = await testContextLimit(mid, `${mid} chars`);
        if (success) {
          low = mid;
        } else {
          high = mid;
        }
        
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      console.log(`\n🎯 PRECISE LIMIT:`);
      console.log(`✅ Maximum working size: ${low} chars (~${Math.floor(low/4)} tokens)`);
      console.log(`❌ Minimum failing size: ${high} chars (~${Math.floor(high/4)} tokens)`);
    }
  }
}

findLimit().catch(console.error);