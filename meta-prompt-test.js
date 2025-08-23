// Meta-Prompting Test: GPT creates a prompt vs my original prompt
async function askGPTToCreatePrompt() {
  const metaPromptRequest = `You are a prompt engineer. Create the BEST possible prompt to get an AI model to generate a JSON task breakdown for any software project.

The prompt should:
1. Ensure valid JSON output (no markdown, no explanations)  
2. Generate realistic development tasks with time estimates
3. Include task priorities, dependencies, and skill requirements
4. Work reliably across different AI models

Return ONLY the optimized prompt text, nothing else.`;

  try {
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b',
        input: metaPromptRequest,
        temperature: 0.3,
        max_tokens: 400
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      const gptCreatedPrompt = messageOutput?.content?.[0]?.text || '';
      
      return gptCreatedPrompt.trim();
    }
  } catch (error) {
    console.error('Failed to get GPT-created prompt:', error);
  }
  
  return null;
}

async function testPrompt(prompt, promptName, testProject) {
  const fullPrompt = prompt.replace('[PROJECT]', testProject).replace('PROJECT_NAME', testProject);
  
  try {
    const startTime = Date.now();
    
    const response = await fetch('https://simple-ai.travis-522.workers.dev', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'bearer tada-ai-2024'
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b',
        input: fullPrompt,
        temperature: 0.2,
        max_tokens: 500
      })
    });
    
    const result = await response.json();
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      const outputs = result.response?.output || [];
      const messageOutput = outputs.find(o => o.type === 'message');
      let text = messageOutput?.content?.[0]?.text || '';
      
      // Clean up any markdown
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Try to find JSON in the response
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        text = jsonMatch[0];
      }
      
      // Test JSON validity
      let isValid = false;
      let taskCount = 0;
      let totalHours = 0;
      let parsedData = null;
      
      try {
        parsedData = JSON.parse(text);
        isValid = true;
        taskCount = parsedData.tasks?.length || 0;
        totalHours = parsedData.hours || parsedData.totalHours || 0;
      } catch (e) {
        isValid = false;
      }
      
      return {
        promptName,
        success: true,
        responseTime,
        isValid,
        taskCount,
        totalHours,
        outputLength: text.length,
        jsonOutput: text,
        hasRealisticTasks: parsedData ? checkTaskQuality(parsedData.tasks) : 0
      };
    }
  } catch (error) {
    return {
      promptName,
      success: false,
      error: error.message
    };
  }
  
  return null;
}

function checkTaskQuality(tasks) {
  if (!tasks || !Array.isArray(tasks)) return 0;
  
  let qualityScore = 0;
  
  for (const task of tasks) {
    // Check for required fields
    if (task.name && task.hours) qualityScore += 1;
    
    // Check for realistic hours (between 1-50)
    if (task.hours >= 1 && task.hours <= 50) qualityScore += 1;
    
    // Check for additional quality indicators
    if (task.priority) qualityScore += 0.5;
    if (task.type || task.category) qualityScore += 0.5;
    if (task.description) qualityScore += 0.5;
    if (task.skills || task.dependencies) qualityScore += 0.5;
  }
  
  return qualityScore;
}

async function runMetaPromptTest() {
  console.log('🧠 META-PROMPTING TEST: GPT vs Human Prompt Engineering');
  console.log('Step 1: Asking GPT to create the perfect prompt...\n');
  
  // Step 1: Get GPT to create a prompt
  const gptCreatedPrompt = await askGPTToCreatePrompt();
  
  if (!gptCreatedPrompt) {
    console.log('❌ Failed to get GPT-created prompt');
    return;
  }
  
  console.log('✅ GPT Created This Prompt:');
  console.log('─'.repeat(80));
  console.log(gptCreatedPrompt);
  console.log('─'.repeat(80));
  
  // My original prompt
  const myPrompt = `Create a JSON task breakdown for building "[PROJECT]".

CRITICAL REQUIREMENTS:
- Output ONLY valid JSON, no markdown, no explanations
- Generate 6-8 realistic development tasks  
- Include accurate time estimates (1-25 hours per task)
- Add priority levels and task types

Required JSON format:
{"project":"[PROJECT]","hours":90,"tasks":[{"name":"Task Name","hours":15,"priority":"high","type":"backend","skills":["Node.js","MongoDB"]}]}

Start your response with { and end with }`;

  console.log('\n🤖 My Original Prompt:');
  console.log('─'.repeat(80));
  console.log(myPrompt);
  console.log('─'.repeat(80));
  
  // Test project
  const testProject = "AI-Powered Code Review Tool";
  
  console.log(`\n🎯 Testing both prompts on: "${testProject}"`);
  console.log('\nStep 2: Testing GPT-created prompt...');
  
  const gptResult = await testPrompt(gptCreatedPrompt, "GPT-Created", testProject);
  
  console.log('\nStep 3: Testing my original prompt...');
  const myResult = await testPrompt(myPrompt, "My Original", testProject);
  
  console.log('\n📊 RESULTS COMPARISON:');
  console.log('='.repeat(80));
  
  if (gptResult && myResult && gptResult.success && myResult.success) {
    console.log(`
🤖 GPT-Created Prompt Results:
   ⏱️  Response Time: ${gptResult.responseTime}ms
   ✅ Valid JSON: ${gptResult.isValid ? 'YES' : 'NO'}
   📋 Tasks Generated: ${gptResult.taskCount}
   ⏲️  Total Hours: ${gptResult.totalHours}
   🎯 Quality Score: ${gptResult.hasRealisticTasks.toFixed(1)}
   📝 Output Length: ${gptResult.outputLength} chars

👨‍💻 My Original Prompt Results:  
   ⏱️  Response Time: ${myResult.responseTime}ms
   ✅ Valid JSON: ${myResult.isValid ? 'YES' : 'NO'}
   📋 Tasks Generated: ${myResult.taskCount}
   ⏲️  Total Hours: ${myResult.totalHours}
   🎯 Quality Score: ${myResult.hasRealisticTasks.toFixed(1)}
   📝 Output Length: ${myResult.outputLength} chars`);
   
   console.log('\n🏆 WINNER:');
   
   let gptScore = 0;
   let myScore = 0;
   
   // Scoring criteria
   if (gptResult.isValid) gptScore += 3;
   if (myResult.isValid) myScore += 3;
   
   if (gptResult.responseTime < myResult.responseTime) gptScore += 1;
   else myScore += 1;
   
   if (gptResult.hasRealisticTasks > myResult.hasRealisticTasks) gptScore += 2;
   else myScore += 2;
   
   if (gptResult.taskCount >= 6 && gptResult.taskCount <= 8) gptScore += 1;
   if (myResult.taskCount >= 6 && myResult.taskCount <= 8) myScore += 1;
   
   if (gptScore > myScore) {
     console.log(`🤖 GPT-CREATED PROMPT WINS! (Score: ${gptScore} vs ${myScore})`);
     console.log('The AI has become the prompt master! 🤯');
   } else if (myScore > gptScore) {
     console.log(`👨‍💻 HUMAN PROMPT WINS! (Score: ${myScore} vs ${gptScore})`);
     console.log('Human prompt engineering still reigns supreme! 💪');
   } else {
     console.log(`🤝 TIE! (Score: ${gptScore} vs ${myScore})`);
     console.log('Both prompts are equally effective!');
   }
   
   console.log('\n📋 JSON OUTPUTS:');
   console.log('\n🤖 GPT-Created Prompt Output:');
   console.log(gptResult.jsonOutput);
   console.log('\n👨‍💻 My Original Prompt Output:');  
   console.log(myResult.jsonOutput);
   
  } else {
    console.log('❌ One or both tests failed');
    if (gptResult && !gptResult.success) console.log(`GPT prompt failed: ${gptResult.error}`);
    if (myResult && !myResult.success) console.log(`My prompt failed: ${myResult.error}`);
  }
}

runMetaPromptTest();