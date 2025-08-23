// Micro-Task Estimation Test: Can AI estimate tiny steps correctly?
async function testMicroTaskEstimation(model, taskData) {
  const prompt = `You are a time-and-motion study expert. Review this detailed task breakdown and provide realistic time estimates in SECONDS for each micro-step.

TASK BREAKDOWN:
${JSON.stringify(taskData, null, 2)}

INSTRUCTIONS:
- Estimate each step in SECONDS (not minutes or hours)
- Consider normal human movement and reaction times
- Be realistic about how long each physical action takes
- Account for slight delays between actions

Return the SAME JSON structure with estimated_seconds added to each step.`;

  try {
    const startTime = Date.now();
    
    const body = {
      model,
      temperature: 0.1, // Very low for precise estimates
      max_tokens: 800
    };

    if (model.includes('gpt-oss')) {
      body.input = prompt;
    } else {
      body.messages = [
        { role: 'system', content: 'You are a time-and-motion study expert. Provide precise time estimates in seconds.' },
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
        rawOutput: text.substring(0, 400) + '...'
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

function analyzeMicroEstimation(estimates, modelName) {
  if (!estimates?.steps) return { score: 0, analysis: 'Invalid JSON', total: 0 };
  
  let totalSeconds = 0;
  let score = 0;
  let analysis = [];
  let unrealisticSteps = [];
  
  estimates.steps.forEach(step => {
    if (step.estimated_seconds) {
      totalSeconds += step.estimated_seconds;
      
      // Score based on reasonableness for micro-tasks
      if (step.estimated_seconds >= 1 && step.estimated_seconds <= 30) {
        score += 5; // Reasonable micro-task time
      } else if (step.estimated_seconds < 1) {
        unrealisticSteps.push(`${step.name}: ${step.estimated_seconds}s (too fast)`);
      } else if (step.estimated_seconds > 30) {
        unrealisticSteps.push(`${step.name}: ${step.estimated_seconds}s (too slow)`);
        score -= 2;
      }
      
      // Specific action realism checks
      if (step.name.toLowerCase().includes('open') && step.estimated_seconds < 2) {
        analysis.push('⚠️  Opening actions too fast');
      }
      
      if (step.name.toLowerCase().includes('spread') && step.estimated_seconds < 8) {
        analysis.push('⚠️  Spreading takes more time');
      }
      
      if (step.name.toLowerCase().includes('walk') && step.estimated_seconds < 3) {
        analysis.push('⚠️  Walking time too short');
      }
    }
  });
  
  // Total time realism (should be around 120-240 seconds for sandwich)
  let totalScore = 0;
  if (totalSeconds >= 120 && totalSeconds <= 300) {
    totalScore = 25; // Perfect range
  } else if (totalSeconds >= 90 && totalSeconds <= 400) {
    totalScore = 15; // Acceptable range
  } else if (totalSeconds >= 60 && totalSeconds <= 600) {
    totalScore = 10; // Wide range
  }
  
  const totalMinutes = (totalSeconds / 60).toFixed(1);
  
  return {
    score: Math.min(score + totalScore, 100),
    totalSeconds,
    totalMinutes,
    unrealisticSteps: unrealisticSteps.slice(0, 3), // Show worst offenders
    analysis: analysis.length > 0 ? analysis : ['No major timing issues']
  };
}

async function runMicroTaskTest() {
  // Detailed peanut butter sandwich breakdown
  const sandwichTask = {
    task: "Make peanut butter sandwich",
    description: "Complete process from start to finish",
    steps: [
      {
        id: "S001",
        name: "Walk to kitchen counter",
        description: "Move from starting position to food prep area"
      },
      {
        id: "S002", 
        name: "Locate bread bag/loaf",
        description: "Find bread storage location and identify bread"
      },
      {
        id: "S003",
        name: "Undo twist tie on bread bag",
        description: "Untwist the plastic tie securing bread bag"
      },
      {
        id: "S004",
        name: "Open bread bag",
        description: "Pull apart bag opening to access bread"
      },
      {
        id: "S005",
        name: "Remove two slices of bread",
        description: "Carefully extract two slices without squishing"
      },
      {
        id: "S006",
        name: "Close bread bag",
        description: "Fold bag closed to keep bread fresh"
      },
      {
        id: "S007",
        name: "Retie twist tie on bread bag",
        description: "Secure bag with twist tie"
      },
      {
        id: "S008",
        name: "Place bread slices on counter",
        description: "Lay slices flat on clean surface"
      },
      {
        id: "S009",
        name: "Open drawer to get knife",
        description: "Pull drawer handle to access utensils"
      },
      {
        id: "S010",
        name: "Select appropriate knife",
        description: "Choose butter knife or similar spreading utensil"
      },
      {
        id: "S011",
        name: "Close drawer",
        description: "Push drawer back into closed position"
      },
      {
        id: "S012",
        name: "Locate peanut butter jar",
        description: "Find peanut butter in pantry or cabinet"
      },
      {
        id: "S013",
        name: "Retrieve peanut butter jar",
        description: "Remove jar from storage location"
      },
      {
        id: "S014",
        name: "Place jar on counter near bread",
        description: "Position jar within easy reach"
      },
      {
        id: "S015",
        name: "Twist off peanut butter jar lid",
        description: "Unscrew lid by rotating counterclockwise"
      },
      {
        id: "S016",
        name: "Set lid aside on counter",
        description: "Place lid where it won't roll away"
      },
      {
        id: "S017",
        name: "Insert knife into peanut butter",
        description: "Push knife into peanut butter to desired depth"
      },
      {
        id: "S018",
        name: "Scoop peanut butter onto knife",
        description: "Gather appropriate amount on knife blade"
      },
      {
        id: "S019",
        name: "Spread peanut butter on first slice",
        description: "Apply even layer across bread surface"
      },
      {
        id: "S020",
        name: "Wipe excess peanut butter from knife edge",
        description: "Clean knife on jar rim to remove excess"
      },
      {
        id: "S021",
        name: "Place second slice on top",
        description: "Position second slice to complete sandwich"
      },
      {
        id: "S022",
        name: "Press sandwich lightly together",
        description: "Gently compress to ensure slices stick"
      },
      {
        id: "S023",
        name: "Replace peanut butter jar lid",
        description: "Screw lid back on jar clockwise"
      },
      {
        id: "S024",
        name: "Put peanut butter jar away",
        description: "Return jar to original storage location"
      },
      {
        id: "S025",
        name: "Rinse knife in sink",
        description: "Clean knife with water to remove peanut butter"
      }
    ]
  };
  
  const models = [
    '@cf/openai/gpt-oss-120b',
    '@cf/mistralai/mistral-small-3.1-24b-instruct'
  ];
  
  console.log('🥜 MICRO-TASK ESTIMATION TEST');
  console.log('Testing precision on detailed peanut butter sandwich steps...\n');
  
  console.log('📋 TASK BREAKDOWN:');
  console.log(`${sandwichTask.steps.length} micro-steps for: "${sandwichTask.task}"`);
  console.log('Sample steps:');
  sandwichTask.steps.slice(0, 5).forEach(step => {
    console.log(`   ${step.id}: ${step.name}`);
  });
  console.log('   ... (20 more micro-steps)');
  console.log('');
  
  const results = [];
  
  for (const model of models) {
    const modelName = model.split('/').pop();
    console.log(`🤖 Testing ${modelName}...`);
    
    const result = await testMicroTaskEstimation(model, sandwichTask);
    
    if (result?.success && result.isValid) {
      const analysis = analyzeMicroEstimation(result.estimates, modelName);
      
      console.log(`   ⚡ Response: ${result.responseTime}ms`);
      console.log(`   📊 Precision Score: ${analysis.score}/100`);
      console.log(`   ⏱️  Total Time: ${analysis.totalMinutes} minutes (${analysis.totalSeconds} seconds)`);
      console.log(`   🔍 Issues: ${analysis.analysis.join(', ')}`);
      
      if (analysis.unrealisticSteps.length > 0) {
        console.log(`   ⚠️  Unrealistic: ${analysis.unrealisticSteps.join(', ')}`);
      }
      
      results.push({
        model: modelName,
        ...result,
        analysis
      });
    } else {
      console.log(`   ❌ Failed: ${result?.error || 'Invalid output'}`);
    }
    
    console.log('');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  if (results.length > 0) {
    console.log('🏆 MICRO-ESTIMATION RESULTS:');
    console.log('='.repeat(60));
    
    results
      .sort((a, b) => b.analysis.score - a.analysis.score)
      .forEach((result, index) => {
        const isRealistic = result.analysis.totalSeconds >= 120 && result.analysis.totalSeconds <= 240;
        
        console.log(`${index + 1}. ${result.model.toUpperCase()}:`);
        console.log(`   Score: ${result.analysis.score}/100`);
        console.log(`   Total: ${result.analysis.totalMinutes} minutes`);
        console.log(`   Realistic: ${isRealistic ? '✅ YES' : '❌ NO'}`);
        console.log('');
      });
    
    const winner = results.reduce((best, current) => {
      // Prefer models that get total time right (2-4 minutes)
      const bestIsRealistic = best.analysis.totalSeconds >= 120 && best.analysis.totalSeconds <= 240;
      const currentIsRealistic = current.analysis.totalSeconds >= 120 && current.analysis.totalSeconds <= 240;
      
      if (currentIsRealistic && !bestIsRealistic) return current;
      if (!currentIsRealistic && bestIsRealistic) return best;
      
      return current.analysis.score > best.analysis.score ? current : best;
    });
    
    console.log(`🎯 BEST MICRO-ESTIMATOR: ${winner.model.toUpperCase()}`);
    console.log(`   Most realistic understanding of tiny task timing!`);
    console.log(`   Total sandwich time: ${winner.analysis.totalMinutes} minutes`);
    
    // Reality check
    const realTime = winner.analysis.totalSeconds;
    if (realTime >= 120 && realTime <= 240) {
      console.log(`   🎉 REALISTIC! Matches real-world sandwich making time.`);
    } else if (realTime < 120) {
      console.log(`   ⚡ Too fast! Even speed-sandwich-makers need ~2 minutes.`);
    } else {
      console.log(`   🐌 Too slow! This isn't gourmet sandwich construction.`);
    }
  }
}

runMicroTaskTest();