// Fair Micro-Task Estimation Test: No hints about time units
async function testFairMicroEstimation(model, taskData) {
  const prompt = `You are a project manager reviewing a detailed task breakdown. Provide realistic time estimates for each step.

TASK BREAKDOWN:
${JSON.stringify(taskData, null, 2)}

INSTRUCTIONS:
- Estimate how long each step takes
- Consider normal human pace and movement
- Be realistic about timing
- Use appropriate time units for each step

Return the SAME JSON structure with estimated_time added to each step (include units like "30 seconds", "2 minutes", etc.).`;

  try {
    const startTime = Date.now();
    
    const body = {
      model,
      temperature: 0.1,
      max_tokens: 1000
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a project manager. Provide realistic time estimates with appropriate units.' },
        { role: 'user', content: prompt }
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
      
      if (model.includes('gpt-oss')) {
        const outputs = result.response?.output || [];
        const messageOutput = outputs.find(o => o.type === 'message');
        text = messageOutput?.content?.[0]?.text || '';
      } else {
        text = result.response?.response || result.response?.content || '';
      }
      
      // Clean and extract JSON
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        text = jsonMatch[0];
      }
      
      // Parse the estimates
      let isValid = false;
      let estimates = null;
      
      try {
        estimates = JSON.parse(text);
        isValid = true;
      } catch (e) {
        isValid = false;
      }
      
      return {
        model: model.split('/').pop(),
        success: true,
        responseTime,
        isValid,
        estimates,
        rawOutput: text.substring(0, 500) + '...'
      };
    }
  } catch (error) {
    return {
      model: model.split('/').pop(),
      success: false,
      error: error.message
    };
  }
  
  return null;
}

function parseTimeToSeconds(timeStr) {
  if (!timeStr) return 0;
  
  const str = timeStr.toLowerCase();
  
  // Extract numbers and units
  const minuteMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|m(?!\w))/);
  const secondMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|s(?!\w))/);
  const hourMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h(?!\w))/);
  
  let totalSeconds = 0;
  
  if (hourMatch) totalSeconds += parseFloat(hourMatch[1]) * 3600;
  if (minuteMatch) totalSeconds += parseFloat(minuteMatch[1]) * 60;
  if (secondMatch) totalSeconds += parseFloat(secondMatch[1]);
  
  // If no units found, assume it's just a number
  if (!hourMatch && !minuteMatch && !secondMatch) {
    const numberMatch = str.match(/(\d+(?:\.\d+)?)/);
    if (numberMatch) {
      const num = parseFloat(numberMatch[1]);
      // Guess units based on magnitude
      if (num > 60) totalSeconds = num; // Assume seconds if large
      else if (num > 10) totalSeconds = num; // Could be seconds
      else totalSeconds = num * 60; // Assume minutes if small
    }
  }
  
  return totalSeconds;
}

function analyzeFairEstimation(estimates, modelName) {
  if (!estimates?.steps) return { score: 0, analysis: 'Invalid JSON', total: 0 };
  
  let totalSeconds = 0;
  let score = 0;
  let analysis = [];
  let timeUnitsUsed = [];
  let sampleEstimates = [];
  
  estimates.steps.forEach((step, index) => {
    if (step.estimated_time) {
      const seconds = parseTimeToSeconds(step.estimated_time);
      totalSeconds += seconds;
      
      // Track what units the model chose
      const timeStr = step.estimated_time.toLowerCase();
      if (timeStr.includes('second')) timeUnitsUsed.push('seconds');
      else if (timeStr.includes('minute')) timeUnitsUsed.push('minutes');
      else if (timeStr.includes('hour')) timeUnitsUsed.push('hours');
      
      // Collect samples for analysis
      if (index < 5) {
        sampleEstimates.push(`${step.name}: ${step.estimated_time}`);
      }
      
      // Score based on reasonableness
      if (seconds >= 2 && seconds <= 20) {
        score += 4; // Perfect micro-task range
      } else if (seconds >= 1 && seconds <= 30) {
        score += 2; // Acceptable range
      } else if (seconds > 60) {
        analysis.push('⚠️  Some steps estimated in minutes');
        score -= 1;
      }
    }
  });
  
  // Total time realism (should be 2-4 minutes for sandwich)
  let totalScore = 0;
  const totalMinutes = totalSeconds / 60;
  
  if (totalMinutes >= 2 && totalMinutes <= 4) {
    totalScore = 30; // Perfect total
  } else if (totalMinutes >= 1.5 && totalMinutes <= 6) {
    totalScore = 20; // Good range
  } else if (totalMinutes >= 1 && totalMinutes <= 10) {
    totalScore = 10; // Acceptable
  }
  
  // Bonus for appropriate unit selection
  const uniqueUnits = [...new Set(timeUnitsUsed)];
  if (uniqueUnits.includes('seconds') && !uniqueUnits.includes('minutes')) {
    score += 10; // Recognized these are micro-tasks
  } else if (uniqueUnits.includes('seconds') && uniqueUnits.includes('minutes')) {
    score += 5; // Mixed units (some steps longer than others)
  }
  
  return {
    score: Math.min(score + totalScore, 100),
    totalSeconds,
    totalMinutes: totalMinutes.toFixed(1),
    unitsUsed: uniqueUnits,
    sampleEstimates: sampleEstimates.slice(0, 3),
    analysis: analysis.length > 0 ? analysis : ['No major issues']
  };
}

async function runFairMicroTest() {
  // Same detailed sandwich breakdown but no time unit hints
  const sandwichTask = {
    task: "Make peanut butter sandwich",
    description: "Complete detailed process",
    steps: [
      { id: "S001", name: "Walk to kitchen counter", description: "Move to food prep area" },
      { id: "S002", name: "Locate bread bag", description: "Find bread storage" },
      { id: "S003", name: "Undo twist tie on bread bag", description: "Untwist plastic tie" },
      { id: "S004", name: "Open bread bag", description: "Pull apart bag opening" },
      { id: "S005", name: "Remove two slices of bread", description: "Extract slices carefully" },
      { id: "S006", name: "Close bread bag", description: "Fold bag closed" },
      { id: "S007", name: "Retie twist tie", description: "Secure bag with tie" },
      { id: "S008", name: "Place bread slices on counter", description: "Lay slices flat" },
      { id: "S009", name: "Open drawer to get knife", description: "Pull drawer handle" },
      { id: "S010", name: "Select butter knife", description: "Choose spreading utensil" },
      { id: "S011", name: "Close drawer", description: "Push drawer closed" },
      { id: "S012", name: "Locate peanut butter jar", description: "Find jar in pantry" },
      { id: "S013", name: "Retrieve peanut butter jar", description: "Remove jar from storage" },
      { id: "S014", name: "Place jar on counter", description: "Position jar nearby" },
      { id: "S015", name: "Twist off jar lid", description: "Unscrew lid counterclockwise" },
      { id: "S016", name: "Set lid aside", description: "Place lid on counter" },
      { id: "S017", name: "Insert knife into peanut butter", description: "Push knife into jar" },
      { id: "S018", name: "Scoop peanut butter onto knife", description: "Gather amount on blade" },
      { id: "S019", name: "Spread peanut butter on bread", description: "Apply even layer" },
      { id: "S020", name: "Wipe excess from knife", description: "Clean knife on jar rim" },
      { id: "S021", name: "Place second slice on top", description: "Complete sandwich" },
      { id: "S022", name: "Press sandwich together", description: "Compress gently" },
      { id: "S023", name: "Replace jar lid", description: "Screw lid back on" },
      { id: "S024", name: "Put jar away", description: "Return to storage" },
      { id: "S025", name: "Rinse knife", description: "Clean with water" }
    ]
  };
  
  const models = [
    '@cf/openai/gpt-oss-120b',
    '@cf/mistralai/mistral-small-3.1-24b-instruct'
  ];
  
  console.log('🥪 FAIR MICRO-TASK ESTIMATION TEST');
  console.log('No hints about time units - let AI choose appropriately...\n');
  
  console.log('📋 SANDWICH BREAKDOWN:');
  console.log(`${sandwichTask.steps.length} detailed steps`);
  console.log('Sample steps:');
  sandwichTask.steps.slice(0, 4).forEach(step => {
    console.log(`   ${step.id}: ${step.name}`);
  });
  console.log('   ... (21 more steps)');
  console.log('');
  
  const results = [];
  
  for (const model of models) {
    const modelName = model.split('/').pop();
    console.log(`🤖 Testing ${modelName}...`);
    
    const result = await testFairMicroEstimation(model, sandwichTask);
    
    if (result?.success && result.isValid) {
      const analysis = analyzeFairEstimation(result.estimates, modelName);
      
      console.log(`   ⚡ Response: ${result.responseTime}ms`);
      console.log(`   📊 Realism Score: ${analysis.score}/100`);
      console.log(`   ⏱️  Total Time: ${analysis.totalMinutes} minutes`);
      console.log(`   📏 Units Used: ${analysis.unitsUsed.join(', ')}`);
      console.log(`   🔍 Sample Estimates:`);
      analysis.sampleEstimates.forEach(sample => {
        console.log(`      ${sample}`);
      });
      console.log(`   ⚠️  Issues: ${analysis.analysis.join(', ')}`);
      
      results.push({
        model: modelName,
        ...result,
        analysis
      });
    } else {
      console.log(`   ❌ Failed: ${result?.error || 'Invalid output'}`);
      console.log(`   Raw output: ${result?.rawOutput || 'None'}`);
    }
    
    console.log('');
    await new Promise(resolve => setTimeout(resolve, 4000));
  }
  
  if (results.length > 0) {
    console.log('🏆 FAIR ESTIMATION RESULTS:');
    console.log('='.repeat(70));
    
    results
      .sort((a, b) => b.analysis.score - a.analysis.score)
      .forEach((result, index) => {
        const totalMins = parseFloat(result.analysis.totalMinutes);
        const isRealistic = totalMins >= 2 && totalMins <= 4;
        
        console.log(`${index + 1}. ${result.model.toUpperCase()}:`);
        console.log(`   Score: ${result.analysis.score}/100`);
        console.log(`   Total: ${result.analysis.totalMinutes} minutes`);
        console.log(`   Realistic: ${isRealistic ? '✅ YES' : '❌ NO'} (should be 2-4 min)`);
        console.log(`   Units: ${result.analysis.unitsUsed.join(', ')}`);
        console.log('');
      });
    
    const winner = results[0]; // Already sorted by score
    const totalMins = parseFloat(winner.analysis.totalMinutes);
    
    console.log(`🎯 WINNER: ${winner.model.toUpperCase()}`);
    console.log(`   Best intuition about micro-task timing!`);
    
    if (totalMins >= 2 && totalMins <= 4) {
      console.log(`   🎉 NAILED IT! ${totalMins} minutes is perfect for sandwich making.`);
    } else if (totalMins < 2) {
      console.log(`   ⚡ Too optimistic! ${totalMins} min is speed-run territory.`);
    } else {
      console.log(`   🐌 Too slow! ${totalMins} min is overthinking a simple sandwich.`);
    }
    
    // Unit choice analysis
    if (winner.analysis.unitsUsed.includes('seconds')) {
      console.log(`   🎯 Smart unit choice: Recognized these are second-level tasks.`);
    } else {
      console.log(`   🤔 Missed granularity: Used larger time units for micro-tasks.`);
    }
  }
}

runFairMicroTest();