// Meta-Prompter System - Converts user questions into structured prompts
const META_PROMPTS = {
  task_estimation: `Transform this user request into a structured prompt for task estimation:

USER REQUEST: "{userQuery}"

RETURN this exact format:
{
  "promptType": "task_estimation",
  "structuredPrompt": "You are a senior project manager. Estimate the time for this task: [task description]. Provide output as JSON: {\\"taskName\\": \\"..\\", \\"estimatedHours\\": {\\"min\\": X, \\"likely\\": Y, \\"max\\": Z}, \\"complexity\\": \\"low/medium/high\\", \\"factors\\": [\\"reason1\\", \\"reason2\\"], \\"risks\\": [\\"risk1\\"]}",
  "expectedFormat": "json",
  "outputModel": "@cf/meta/llama-3.1-8b-instruct"
}`,

  task_breakdown: `Transform this user request into a structured prompt for task breakdown:

USER REQUEST: "{userQuery}"

RETURN this exact format:
{
  "promptType": "task_breakdown", 
  "structuredPrompt": "Break down this project into detailed tasks: [project description]. Return ONLY valid JSON: {\\"project\\": \\"Project Name\\", \\"totalHours\\": 120, \\"phases\\": [{\\"name\\": \\"Phase 1\\", \\"tasks\\": [{\\"name\\": \\"Task Name\\", \\"hours\\": 8, \\"priority\\": \\"high\\", \\"type\\": \\"backend\\", \\"dependencies\\": []}]}]}",
  "expectedFormat": "json",
  "outputModel": "@cf/openai/gpt-oss-120b"
}`,

  code_review: `Transform this user request into a structured prompt for code review:

USER REQUEST: "{userQuery}"

RETURN this exact format:
{
  "promptType": "code_review",
  "structuredPrompt": "Review this code: [code]. Return XML: <review><score>X/10</score><issues><issue severity='high'>Description</issue></issues><suggestions><suggestion>Improvement</suggestion></suggestions></review>",
  "expectedFormat": "xml", 
  "outputModel": "@cf/openai/gpt-oss-20b"
}`,

  general_question: `Transform this user request into a structured prompt for general questions:

USER REQUEST: "{userQuery}"

RETURN this exact format:
{
  "promptType": "general_question",
  "structuredPrompt": "Answer this question concisely and practically: [question]. Focus on actionable advice.",
  "expectedFormat": "text",
  "outputModel": "@cf/meta/llama-3.1-8b-instruct"
}`
};

async function identifyIntent(userQuery) {
  // Simple intent classification based on keywords
  const query = userQuery.toLowerCase();
  
  if (query.includes('estimate') || query.includes('how long') || query.includes('time')) {
    return 'task_estimation';
  } else if (query.includes('break down') || query.includes('tasks') || query.includes('project plan')) {
    return 'task_breakdown';  
  } else if (query.includes('review') || query.includes('check code') || query.includes('code quality')) {
    return 'code_review';
  } else {
    return 'general_question';
  }
}

async function generateMetaPrompt(userQuery, intent) {
  const metaPromptTemplate = META_PROMPTS[intent];
  const promptForAI = metaPromptTemplate.replace('{userQuery}', userQuery);
  
  try {
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/meta/llama-3.1-8b-instruct', // Fast meta-prompter
        messages: [
          { role: 'system', content: 'You are a prompt engineer. Return ONLY valid JSON, no other text.' },
          { role: 'user', content: promptForAI }
        ],
        temperature: 0.1,
        max_tokens: 300
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const text = result.response?.response || '';
      
      try {
        const promptConfig = JSON.parse(text);
        return promptConfig;
      } catch (e) {
        // Fallback to simple prompt structure
        return {
          promptType: intent,
          structuredPrompt: `${userQuery}. Provide detailed response.`,
          expectedFormat: 'text',
          outputModel: '@cf/meta/llama-3.1-8b-instruct'
        };
      }
    }
  } catch (error) {
    console.error('Meta-prompt generation failed:', error);
  }
  
  return null;
}

async function executeStructuredPrompt(promptConfig, userQuery) {
  const actualPrompt = promptConfig.structuredPrompt.replace('[task description]', userQuery)
                                                    .replace('[project description]', userQuery)  
                                                    .replace('[code]', userQuery)
                                                    .replace('[question]', userQuery);
  
  try {
    const body = {
      model: promptConfig.outputModel,
      temperature: 0.2,
      max_tokens: 500
    };

    if (promptConfig.outputModel.includes('gpt-oss')) {
      body.input = actualPrompt;
    } else {
      body.messages = [
        { role: 'system', content: `You are an expert. Output in ${promptConfig.expectedFormat.toUpperCase()} format only.` },
        { role: 'user', content: actualPrompt }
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
      let text = '';
      
      if (promptConfig.outputModel.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      return {
        success: true,
        response: text,
        model: promptConfig.outputModel,
        format: promptConfig.expectedFormat,
        tokens: result.response?.usage?.total_tokens || 0
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
  
  return { success: false, error: 'Unknown error' };
}

async function processUserQuery(userQuery) {
  console.log(`🤔 User Query: "${userQuery}"`);
  
  // Step 1: Identify intent
  const intent = await identifyIntent(userQuery);
  console.log(`🎯 Detected Intent: ${intent}`);
  
  // Step 2: Generate meta-prompt
  console.log(`🔄 Generating structured prompt...`);
  const promptConfig = await generateMetaPrompt(userQuery, intent);
  
  if (!promptConfig) {
    console.log('❌ Failed to generate meta-prompt');
    return;
  }
  
  console.log(`📝 Structured Prompt: ${promptConfig.structuredPrompt.substring(0, 100)}...`);
  console.log(`🤖 Selected Model: ${promptConfig.outputModel}`);
  console.log(`📄 Expected Format: ${promptConfig.expectedFormat}`);
  
  // Step 3: Execute structured prompt
  console.log(`🚀 Executing with AI model...`);
  const result = await executeStructuredPrompt(promptConfig, userQuery);
  
  if (result.success) {
    console.log(`✅ Success! (${result.tokens} tokens)`);
    console.log(`📋 Response:\n${result.response}\n`);
  } else {
    console.log(`❌ Failed: ${result.error}`);
  }
  
  return result;
}

// Test the meta-prompting system
async function testMetaPrompter() {
  const testQueries = [
    "How long would it take to build a REST API with user authentication?",
    "Break down a social media dashboard project into tasks",  
    "Review this React component for best practices",
    "What's the best database for a chat application?"
  ];
  
  console.log('🧠 META-PROMPTER SYSTEM TEST\n');
  console.log('This system transforms user questions into optimized prompts\n');
  
  for (const query of testQueries) {
    await processUserQuery(query);
    console.log('─'.repeat(80));
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
}

testMetaPrompter();