// Test XML output with better prompts for Mistral and DeepSeek
async function testXMLOutput(model) {
  // Much more explicit XML prompt
  const xmlPrompt = `Create a project breakdown for "Real-time Chat Application" backend.

CRITICAL: Output MUST be valid XML only. No explanations, no markdown, no other text.

Required XML structure:
<project name="Real-time Chat Application" totalHours="60">
  <task id="1" priority="high" hours="12" type="backend">
    <name>WebSocket server setup</name>
    <description>Socket.io integration with Express</description>
    <skills>Node.js,Socket.io,Express</skills>
  </task>
</project>

Generate exactly 5 tasks. Start with <project and end with </project>.`;

  try {
    const body = {
      model,
      temperature: 0.1, // Very low for structured output
      max_tokens: 400
    };

    if (model.includes('gpt-oss')) {
      body.input = xmlPrompt;
    } else {
      body.messages = [
        { 
          role: 'system', 
          content: 'You are an XML generator. Output ONLY valid XML. No markdown, no explanations, no ```xml blocks. Start with <project.' 
        },
        { role: 'user', content: xmlPrompt }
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
      
      // Check XML validity
      let isValid = false;
      let taskCount = 0;
      
      // Clean up any markdown artifacts
      text = text.replace(/```xml\n?/g, '').replace(/```\n?/g, '').trim();
      
      if (text.startsWith('<project') && text.includes('</project>')) {
        isValid = true;
        taskCount = (text.match(/<task/g) || []).length;
      }
      
      return {
        model: model.split('/').pop(),
        status: '✅',
        time: responseTime + 'ms',
        valid: isValid ? '✅' : '❌',
        tasks: taskCount,
        preview: text.substring(0, 150) + '...',
        fullXML: text
      };
    } else {
      return { 
        model: model.split('/').pop(),
        status: '❌',
        error: result.error?.substring(0, 80) || 'Unknown error'
      };
    }
  } catch (error) {
    return { 
      model: model.split('/').pop(),
      status: '❌', 
      error: error.message?.substring(0, 80) || 'Request failed'
    };
  }
}

async function testImprovedJSON(model) {
  // Better JSON prompt with explicit instructions for each model
  let jsonPrompt;
  
  if (model.includes('mistral')) {
    jsonPrompt = `Task: Create project breakdown for "Mobile Banking App API"

Instructions for Mistral:
- Output raw JSON only
- No code blocks, no markdown
- No explanations before or after
- Start directly with {

JSON Schema:
{"project":"Mobile Banking App API","hours":90,"tasks":[{"name":"OAuth2 Authentication","hours":15,"type":"security"},{"name":"Account Management API","hours":20,"type":"core"}]}

Generate 5 tasks following this exact format.`;
  } else if (model.includes('deepseek')) {
    jsonPrompt = `Generate a task list JSON for "Mobile Banking App API" project.

DeepSeek specific instructions:
- Return only valid JSON
- No partial responses
- Complete the full structure
- 5 tasks total

Expected JSON:
{"project":"Mobile Banking App API","hours":90,"tasks":[{"name":"Task Name","hours":15,"type":"backend","priority":"high"}]}`;
  } else {
    jsonPrompt = `Create project breakdown for "Mobile Banking App API".

Return valid JSON only:
{"project":"Mobile Banking App API","hours":90,"tasks":[{"name":"OAuth2 Authentication","hours":15,"type":"security","priority":"high"}]}

Generate exactly 5 tasks.`;
  }

  try {
    const body = {
      model,
      temperature: 0.1,
      max_tokens: 400
    };

    if (model.includes('gpt-oss')) {
      body.input = jsonPrompt;
    } else {
      body.messages = [
        { 
          role: 'system', 
          content: 'You are a JSON generator. Output ONLY valid JSON. No markdown blocks, no explanations.' 
        },
        { role: 'user', content: jsonPrompt }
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
      
      // Clean up markdown artifacts
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Test JSON validity
      let isValid = false;
      let taskCount = 0;
      
      try {
        const parsed = JSON.parse(text);
        isValid = true;
        taskCount = parsed.tasks?.length || 0;
      } catch (e) {
        isValid = false;
      }
      
      return {
        model: model.split('/').pop(),
        status: '✅',
        time: responseTime + 'ms',
        valid: isValid ? '✅' : '❌',
        tasks: taskCount,
        preview: text.substring(0, 120) + '...'
      };
    } else {
      return { 
        model: model.split('/').pop(),
        status: '❌',
        error: result.error?.substring(0, 80) || 'Unknown error'
      };
    }
  } catch (error) {
    return { 
      model: model.split('/').pop(),
      status: '❌', 
      error: error.message?.substring(0, 80) || 'Request failed'
    };
  }
}

async function runTests() {
  const models = [
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
    '@cf/deepseek-ai/deepseek-math-7b-instruct',
    '@cf/openai/gpt-oss-120b',
    '@cf/meta/llama-3.1-8b-instruct'
  ];
  
  console.log('🔥 XML OUTPUT TEST');
  console.log('Model                    Status  Time      Valid Tasks Preview');
  console.log('─'.repeat(80));
  
  for (const model of models) {
    const result = await testXMLOutput(model);
    
    if (result.status === '✅') {
      const modelName = result.model.padEnd(24);
      const time = result.time.padEnd(9);
      const tasks = result.tasks.toString().padEnd(5);
      
      console.log(`${modelName} ${result.status}     ${time} ${result.valid}     ${tasks} ${result.preview}`);
      
      if (result.valid === '✅') {
        console.log(`   📋 Full XML:\n${result.fullXML}\n`);
      }
    } else {
      console.log(`${result.model.padEnd(24)} ${result.status}     ERROR: ${result.error}`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  console.log('\n🔥 IMPROVED JSON TEST');
  console.log('Model                    Status  Time      Valid Tasks Preview');
  console.log('─'.repeat(80));
  
  for (const model of models) {
    const result = await testImprovedJSON(model);
    
    if (result.status === '✅') {
      const modelName = result.model.padEnd(24);
      const time = result.time.padEnd(9);
      const tasks = result.tasks.toString().padEnd(5);
      
      console.log(`${modelName} ${result.status}     ${time} ${result.valid}     ${tasks} ${result.preview}`);
    } else {
      console.log(`${result.model.padEnd(24)} ${result.status}     ERROR: ${result.error}`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
}

runTests();