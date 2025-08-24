const { AIAssistant } = require('./test-ai-assistant.js');

async function testAllParams() {
  const aiAssistant = new AIAssistant();
  
  // Load all task tools
  await aiAssistant.authenticate();
  await aiAssistant.availableTools.find(t => t.name === 'get_tools_for_category').implementation({ category: 'tasks' });
  
  // Override to send ALL parameters and minimal prompt
  aiAssistant.buildSystemPrompt = function() {
    return `Use tools to complete requests. Call end() when finished.

Available tools:
${this.availableTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}`;
  };
  
  // Override to send ALL parameters
  const originalCallAI = aiAssistant.callAI.bind(aiAssistant);
  aiAssistant.callAI = async function(userMessage) {
    const messages = [
      { role: 'system', content: this.buildSystemPrompt() },
      ...this.conversationHistory,
      { role: 'user', content: userMessage.trim() }
    ];
    
    const requestPayload = {
      messages,
      tools: this.availableTools.map(tool => ({
        name: tool.name,
        description: tool.description,
        parameters: tool.fullParameters || tool.parameters || {}
      })),
      model: '@cf/mistralai/mistral-small-3.1-24b-instruct',
      response_format: { type: "json_object" }
    };
    
    console.log(`🔥 SENDING ALL TOOLS WITH ALL PARAMETERS:`);
    const requestStr = JSON.stringify(requestPayload, null, 2);
    const fs = require('fs');
    const requestFile = `/tmp/all-params-request-${Date.now()}.json`;
    fs.writeFileSync(requestFile, requestStr);
    console.log(`💾 Request saved to ${requestFile}`);
    console.log(`📏 Request size: ${requestStr.length} chars`);
    console.log(`🔧 Tools: ${this.availableTools.length}`);
    
    const axios = require('axios');
    const response = await axios.post('https://simple-ai-assistant.travis-522.workers.dev', requestPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      }
    });
    return response.data;
  };
  
  const response = await aiAssistant.processUserMessage("Create a new task called test");
  console.log("Final response:", response);
}

testAllParams().catch(console.error);