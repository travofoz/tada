const axios = require('axios');
const fs = require('fs');

const API_BASE = 'http://0.0.0.0:3700';

class AllToolsTest {
  constructor() {
    this.baseUrl = API_BASE;
    this.conversationHistory = [];
    this.availableTools = [];
  }

  async authenticate() {
    console.log('🔐 Authenticating...');
    
    // Step 1: Get CSRF token
    const signinResponse = await axios.get(`${API_BASE}/api/auth/signin`, {
      maxRedirects: 0,
      validateStatus: () => true
    });
    const cookieArray = signinResponse.headers['set-cookie'];
    const cookies = cookieArray ? cookieArray.join('; ') : null;
    
    if (!cookies) {
      throw new Error('No cookies returned from signin');
    }
    
    const csrfMatch = cookies.match(/next-auth\.csrf-token=([^;%]+)/);
    
    if (!csrfMatch) {
      throw new Error(`Failed to get CSRF token. Cookies: ${cookies}`);
    }
    
    const csrfToken = decodeURIComponent(csrfMatch[1]);
    
    // Step 2: POST credentials using collected cookies to get session token  
    const authResponse = await axios.post(`${API_BASE}/api/auth/callback/credentials`, 
      `email=tada@meatspace.lol&password=stream shark palace mango&csrfToken=${csrfToken}`,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': cookies
        },
        maxRedirects: 0,
        validateStatus: () => true
      }
    );
    
    const authCookies = authResponse.headers['set-cookie'];
    if (!authCookies) {
      throw new Error(`Authentication failed. Status: ${authResponse.status}`);
    }
    
    this.cookies = authCookies.join('; ');
    console.log('✅ Authentication successful');
    return true;
  }

  async loadAllTools() {
    // Get all categories
    const manifest = await axios.get(`${API_BASE}/api/tools/manifest`, {
      headers: { Cookie: this.cookies }
    });
    
    const categories = Object.keys(manifest.data);
    console.log(`🔍 Found ${categories.length} categories: ${categories.join(', ')}`);
    
    // Load all tools from all categories
    for (const category of categories) {
      try {
        const toolsResponse = await axios.get(`${API_BASE}/api/tools/${category}`, {
          headers: { Cookie: this.cookies }
        });
        
        const tools = toolsResponse.data.tools || [];
        console.log(`📝 Loading ${tools.length} tools from ${category}`);
        
        for (const tool of tools) {
          this.availableTools.push({
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters || {}
          });
        }
      } catch (error) {
        console.log(`⚠️  Failed to load ${category}: ${error.message}`);
      }
    }
    
    console.log(`🔧 Total tools loaded: ${this.availableTools.length}`);
  }

  async callAI(userMessage) {
    const messages = [
      { 
        role: 'system', 
        content: `AI assistant for TADA project management. Execute user requests using tools. Call end() when finished.

Available tools:
${this.availableTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}`
      },
      ...this.conversationHistory,
      { role: 'user', content: userMessage.trim() }
    ];
    
    const requestPayload = {
      messages,
      tools: this.availableTools.map(tool => ({
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      })),
      model: '@cf/mistralai/mistral-small-3.1-24b-instruct'
    };
    
    console.log(`🔥 SENDING REQUEST TO WORKER:`);
    const requestStr = JSON.stringify(requestPayload, null, 2);
    const requestFile = `/tmp/all-tools-request-${Date.now()}.json`;
    fs.writeFileSync(requestFile, requestStr);
    console.log(`💾 Request saved to ${requestFile}`);
    console.log(`📏 Request size: ${requestStr.length} chars`);
    
    const response = await fetch(`${this.baseUrl}/api/ai/worker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestStr
    });
    
    const result = await response.json();
    console.log(`📥 AI Response:`, result);
    
    return result;
  }
}

async function testAllTools() {
  const tester = new AllToolsTest();
  await tester.authenticate();
  await tester.loadAllTools();
  
  console.log('\n🚀 Testing with ALL tools loaded...');
  const result = await tester.callAI("Create a new task called test");
  console.log('\n✅ Final result:', result);
}

testAllTools().catch(console.error);