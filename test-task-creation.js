const { AIAssistant } = require('./test-ai-assistant.js');

async function testTaskCreation() {
  const aiAssistant = new AIAssistant();
  const response = await aiAssistant.processUserMessage("Create a new task called test");
  console.log("Final response:", response);
}

testTaskCreation().catch(console.error);