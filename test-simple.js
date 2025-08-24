const { AIAssistant } = require('./test-ai-assistant.js');

async function testSimple() {
  const aiAssistant = new AIAssistant();
  
  // Override the system prompt to be completely minimal
  aiAssistant.buildSystemPrompt = function() {
    return `AI assistant for TADA project management. Execute user requests using tools. Call end() when finished.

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
      model: '@cf/mistralai/mistral-small-3.1-24b-instruct'
    };
    
    console.log(`🔥 SENDING REQUEST TO WORKER:`);
    const requestStr = JSON.stringify(requestPayload, null, 2);
    const fs = require('fs');
    const requestFile = `/tmp/failing-request-${Date.now()}.json`;
    fs.writeFileSync(requestFile, requestStr);
    console.log(`💾 Request saved to ${requestFile}`);
    console.log(`📏 Request size: ${requestStr.length} chars`);
    
    const response = await fetch(`${this.baseUrl}/api/ai/worker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestStr
    });
    
    const result = await response.json();
    return result;
  };
  
  // Load all tools upfront
  await aiAssistant.authenticate();
  
  // Load task tools immediately
  const taskTools = await aiAssistant.availableTools.find(t => t.name === 'get_tools_for_category').implementation({ category: 'tasks' });
  console.log(`Loaded ${taskTools.tools.length} task tools`);
  
  // First attempt
  try {
    const response = await aiAssistant.processUserMessage("Create a new task called test");
    console.log("Final response:", response);
  } catch (error) {
    console.log("First attempt failed, trying again with hint about parameters...");
    const response2 = await aiAssistant.processUserMessage("The createTask needs a title parameter. Try createTask with title='test'");
    console.log("Second attempt response:", response2);
  }
}

testSimple().catch(console.error);