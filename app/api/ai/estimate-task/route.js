import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';

/**
 * POST /api/ai/estimate-task
 * AI-powered task estimation using Cloudflare Workers AI
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      taskDescription, 
      taskType, 
      complexity,
      prompt,
      similarTasks = []
    } = body;

    if (!taskDescription?.trim()) {
      return NextResponse.json({ error: 'Task description is required' }, { status: 400 });
    }

    // Get historical tasks for this user/team for better estimates
    const historicalTasks = await getHistoricalTasks(session.user.id, taskType);
    console.log('Found historical tasks:', historicalTasks.length);

    // Call Cloudflare Worker for AI estimation
    const workerUrl = process.env.AI_ESTIMATOR_WORKER_URL || 'https://tada-ai-estimator.your-name.workers.dev';
    
    const estimatorResponse = await fetch(`${workerUrl}/estimate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.AI_WORKER_TOKEN || 'no-token'}`
      },
      body: JSON.stringify({
        taskDescription,
        taskType,
        complexity,
        historicalTasks,
        context: {
          userId: session.user.id,
          timestamp: new Date().toISOString()
        }
      })
    });

    if (!estimatorResponse.ok) {
      console.error('Worker response not ok:', estimatorResponse.status, await estimatorResponse.text());
      
      // Fallback to simple estimation
      const fallbackEstimation = generateFallbackEstimation(taskDescription, taskType, complexity);
      return NextResponse.json({ 
        estimation: fallbackEstimation,
        source: 'fallback',
        message: 'Using fallback estimation due to AI service unavailability'
      });
    }

    const aiResult = await estimatorResponse.json();
    console.log('AI estimation result:', aiResult);

    // Store the estimation for future learning
    await storeEstimation(session.user.id, {
      taskDescription,
      taskType,
      complexity,
      estimation: aiResult.estimation,
      source: 'cloudflare-ai'
    });

    return NextResponse.json(aiResult);

  } catch (error) {
    console.error('AI estimation error:', error);

    // Always provide a fallback
    try {
      const body = await request.json();
      const fallbackEstimation = generateFallbackEstimation(
        body.taskDescription, 
        body.taskType, 
        body.complexity
      );
      
      return NextResponse.json({
        estimation: fallbackEstimation,
        source: 'fallback',
        error: 'AI service temporarily unavailable',
        message: 'Using rule-based estimation as fallback'
      });
    } catch (fallbackError) {
      return NextResponse.json({ 
        error: 'Estimation failed',
        message: 'Unable to provide time estimate'
      }, { status: 500 });
    }
  }
}

/**
 * Get historical task completion data for learning
 */
async function getHistoricalTasks(userId, taskType = null) {
  try {
    let query = `
      SELECT 
        id,
        title,
        description,
        task_type,
        complexity,
        estimated_hours,
        actual_hours,
        factors,
        created_at,
        completed_at
      FROM task_completions 
      WHERE user_id = ? 
        AND actual_hours > 0
        AND actual_hours < 500
    `;
    
    const params = [userId];
    
    if (taskType) {
      query += ' AND task_type = ?';
      params.push(taskType);
    }
    
    query += ' ORDER BY completed_at DESC LIMIT 20';
    
    const tasks = database.select(query, params);
    
    return tasks.map(task => ({
      ...task,
      factors: task.factors ? JSON.parse(task.factors) : [],
      hours: task.actual_hours || task.estimated_hours,
      actualHours: task.actual_hours,
      estimatedHours: task.estimated_hours,
      accuracy: task.actual_hours && task.estimated_hours ? 
        Math.abs(1 - Math.abs(task.estimated_hours - task.actual_hours) / task.actual_hours) : 0
    }));
  } catch (error) {
    console.error('Error fetching historical tasks:', error);
    return [];
  }
}

/**
 * Store estimation for future learning
 */
async function storeEstimation(userId, estimationData) {
  try {
    const estimationId = `est_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    database.insert(`
      INSERT INTO ai_estimations (
        id, user_id, task_description, task_type, complexity,
        estimated_hours_min, estimated_hours_likely, estimated_hours_max,
        confidence, factors, risks, source, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [
      estimationId,
      userId,
      estimationData.taskDescription,
      estimationData.taskType,
      estimationData.complexity,
      estimationData.estimation.hours.minimum,
      estimationData.estimation.hours.mostLikely,
      estimationData.estimation.hours.maximum,
      estimationData.estimation.confidence || 5,
      JSON.stringify(estimationData.estimation.factors || []),
      JSON.stringify(estimationData.estimation.risks || []),
      estimationData.source || 'unknown'
    ]);
    
    console.log('Stored estimation for learning:', estimationId);
  } catch (error) {
    console.error('Error storing estimation:', error);
    // Don't fail the main request if logging fails
  }
}

/**
 * Fallback estimation when AI is unavailable
 */
function generateFallbackEstimation(taskDescription, taskType, complexity) {
  const baseEstimates = {
    'feature': { min: 8, likely: 16, max: 32 },
    'bug-fix': { min: 2, likely: 4, max: 12 },
    'refactor': { min: 4, likely: 8, max: 20 },
    'testing': { min: 2, likely: 6, max: 16 },
    'documentation': { min: 1, likely: 3, max: 8 },
    'research': { min: 4, likely: 12, max: 40 },
    'integration': { min: 6, likely: 16, max: 48 },
    'optimization': { min: 3, likely: 8, max: 24 },
    'ui-ux': { min: 4, likely: 12, max: 28 }
  };

  const complexityMultipliers = {
    'low': 1.0,
    'medium': 1.5,
    'high': 2.2,
    'very-high': 3.5
  };

  const base = baseEstimates[taskType] || baseEstimates['feature'];
  const multiplier = complexityMultipliers[complexity] || 1.5;

  return {
    hours: {
      minimum: Math.ceil(base.min * multiplier),
      mostLikely: Math.ceil(base.likely * multiplier), 
      maximum: Math.ceil(base.max * multiplier)
    },
    confidence: 6,
    factors: [
      `Task type: ${taskType}`,
      `Complexity: ${complexity}`, 
      'Rule-based estimation',
      'Based on historical patterns'
    ],
    risks: [
      'Limited context analysis',
      'No historical task similarity',
      'Generic complexity assessment'
    ],
    breakdown: [
      { name: "Analysis & Planning", hours: Math.ceil(base.likely * multiplier * 0.2), percentage: 20 },
      { name: "Implementation", hours: Math.ceil(base.likely * multiplier * 0.5), percentage: 50 },
      { name: "Testing", hours: Math.ceil(base.likely * multiplier * 0.2), percentage: 20 },
      { name: "Review & Polish", hours: Math.ceil(base.likely * multiplier * 0.1), percentage: 10 }
    ]
  };
}