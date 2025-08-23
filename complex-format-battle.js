// Complex Schema Battle: GPT vs Mistral vs Llama (JSON vs XML)
const COMPLEX_SCHEMA = {
  json: `{"project":{"id":"string","name":"string","budget":{"allocated":number,"spent":number},"team":{"pm":{"name":"string","rate":number},"devs":[{"name":"string","role":"frontend|backend","rate":number}]},"phases":[{"id":"string","name":"string","tasks":[{"id":"string","name":"string","hours":number,"assigned_to":"string","status":"todo|done"}]}],"risks":[{"type":"technical|budget","impact":"low|high"}]}}`,
  
  xml: `<project id="string" name="string" status="active">
  <budget allocated="number" spent="number"/>
  <team>
    <pm name="string" rate="number"/>
    <dev name="string" role="frontend|backend" rate="number"/>
  </team>
  <phase id="string" name="string">
    <task id="string" name="string" hours="number" assignee="string"/>
  </phase>
  <risk type="technical|budget" impact="low|high" description="string"/>
</project>`
};

async function createSchemaEnforcer(format, model) {
  const schema = COMPLEX_SCHEMA[format];
  const metaPrompt = `Create a prompt that forces AI to output ONLY valid ${format.toUpperCase()} following this schema:

${schema}

Your prompt (under 50 words):`;

  try {
    const body = {
      model,
      temperature: 0.2,
      max_tokens: 150
    };

    if (model.includes('gpt-oss')) {
      body.input = metaPrompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a schema enforcer. Be concise.' },
        { role: 'user', content: metaPrompt }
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
      
      if (model.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      return text.trim();
    }
  } catch (error) {
    console.error(`Schema enforcer creation failed for ${model}:`, error);
  }
  
  return null;
}

async function testComplexOutput(enforcerPrompt, format, executorModel, userRequest) {
  const fullPrompt = enforcerPrompt + ' for: ' + userRequest;
  
  try {
    const startTime = Date.now();
    
    const body = {
      model: executorModel,
      temperature: 0.3,
      max_tokens: 800
    };

    if (executorModel.includes('gpt-oss')) {
      body.input = fullPrompt;
    } else {
      body.messages = [
        { role: 'system', content: `Output ONLY valid ${format.toUpperCase()}, no other text.` },
        { role: 'user', content: fullPrompt }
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
    const responseTime = Date.now() - startTime;
    
    if (result.success) {
      let text = '';
      
      if (executorModel.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      // Clean up
      text = text.replace(/```json\n?/g, '').replace(/```xml\n?/g, '').replace(/```\n?/g, '').trim();
      
      // Test validity
      let isValid = false;
      let elementCount = 0;
      
      if (format === 'json') {
        try {
          const parsed = JSON.parse(text);
          isValid = true;
          
          // Count complexity
          if (parsed.project) {
            elementCount += 1;
            if (parsed.project.team) elementCount += 1;
            if (parsed.project.phases) elementCount += parsed.project.phases.length;
            if (parsed.project.risks) elementCount += parsed.project.risks.length;
          }
        } catch (e) {
          isValid = false;
        }
      } else { // XML
        if (text.includes('<project') && text.includes('</project>')) {
          isValid = true;
          elementCount = (text.match(/<\w+/g) || []).length; // Count XML elements
        }
      }
      
      return {
        model: executorModel.split('/').pop(),
        format,
        success: true,
        responseTime,
        isValid,
        elementCount,
        outputLength: text.length,
        preview: text.substring(0, 200) + '...'
      };
    }
  } catch (error) {
    return {
      model: executorModel.split('/').pop(),
      format,
      success: false,
      error: error.message
    };
  }
  
  return null;
}

async function runComplexFormatBattle() {
  const models = [
    '@cf/openai/gpt-oss-120b',
    '@cf/mistralai/mistral-small-3.1-24b-instruct', 
    '@cf/meta/llama-3.1-8b-instruct'
  ];
  
  const formats = ['json', 'xml'];
  const userRequest = "build me a cryptocurrency trading platform with AI analytics";
  
  console.log('⚔️  COMPLEX SCHEMA FORMAT BATTLE');
  console.log(`User request: "${userRequest}"`);
  console.log('Testing: GPT-OSS 120B vs Mistral vs Llama (JSON vs XML)\n');
  
  const results = [];
  
  for (const format of formats) {
    console.log(`🎯 TESTING ${format.toUpperCase()} FORMAT:`);
    console.log('='.repeat(60));
    
    for (const model of models) {
      const modelName = model.split('/').pop();
      
      console.log(`\n📝 ${modelName} creating ${format.toUpperCase()} enforcer...`);
      
      const enforcerPrompt = await createSchemaEnforcer(format, model);
      
      if (!enforcerPrompt) {
        console.log(`   ❌ Failed to create enforcer`);
        continue;
      }
      
      console.log(`   ✅ Enforcer created (${enforcerPrompt.length} chars)`);
      
      // Test with same model as enforcer
      console.log(`   🔬 Testing with ${modelName}...`);
      const result = await testComplexOutput(enforcerPrompt, format, model, userRequest);
      
      if (result) {
        results.push(result);
        
        if (result.success) {
          console.log(`      ⚡ ${result.responseTime}ms`);
          console.log(`      ✅ Valid: ${result.isValid ? 'YES' : 'NO'}`);  
          console.log(`      📊 Elements: ${result.elementCount}`);
          console.log(`      📏 Length: ${result.outputLength} chars`);
          console.log(`      👀 ${result.preview}`);
        } else {
          console.log(`      ❌ Failed: ${result.error}`);
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    console.log('\n');
  }
  
  // Battle Analysis
  console.log('\n🏆 BATTLE RESULTS:');
  console.log('='.repeat(80));
  
  const successful = results.filter(r => r.success && r.isValid);
  
  console.log(`\n📊 SUCCESS RATE: ${successful.length}/${results.length} (${Math.round(successful.length/results.length*100)}%)`);
  
  // By format
  ['json', 'xml'].forEach(format => {
    const formatResults = successful.filter(r => r.format === format);
    console.log(`\n${format.toUpperCase()} Champions:`);
    
    formatResults
      .sort((a, b) => (b.elementCount - a.elementCount) || (a.responseTime - b.responseTime))
      .forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.model}: ${result.elementCount} elements, ${result.responseTime}ms`);
      });
  });
  
  // Speed champions
  console.log('\n🏃‍♂️ SPEED CHAMPIONS:');
  successful
    .sort((a, b) => a.responseTime - b.responseTime)
    .slice(0, 3)
    .forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.model} (${result.format}): ${result.responseTime}ms`);
    });
  
  // Complexity champions  
  console.log('\n🎯 MOST COMPLEX OUTPUT:');
  successful
    .sort((a, b) => b.elementCount - a.elementCount)
    .slice(0, 3)
    .forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.model} (${result.format}): ${result.elementCount} elements`);
    });
  
  // Final verdict
  const bestOverall = successful.reduce((best, current) => {
    const bestScore = (best.isValid ? 10 : 0) + best.elementCount - (best.responseTime / 1000);
    const currentScore = (current.isValid ? 10 : 0) + current.elementCount - (current.responseTime / 1000);
    return currentScore > bestScore ? current : best;
  });
  
  if (bestOverall) {
    console.log(`\n👑 ULTIMATE CHAMPION: ${bestOverall.model} (${bestOverall.format.toUpperCase()})`);
    console.log(`    Complex schema enforcer supreme! 🎉`);
  }
}

runComplexFormatBattle();