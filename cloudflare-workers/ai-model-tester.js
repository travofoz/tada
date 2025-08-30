export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const systemPrompt = url.searchParams.get('system') || 'You are a helpful assistant.';
    const userPrompt = url.searchParams.get('user') || 'Hello, how are you?';

    // Models to test - starting with the free tier ones
    const modelsToTest = [
      '@cf/meta/llama-3.1-8b-instruct',
      '@cf/meta/llama-3-8b-instruct', 
      '@cf/mistralai/mistral-7b-instruct-v0.2',
      '@cf/google/gemma-7b-it',
      '@cf/openai/gpt-oss-20b',
      '@cf/openai/gpt-oss-120b',
      '@cf/qwen/qwen1.5-14b-chat',
      '@cf/meta/llama-2-7b-chat-fp16'
    ];

    const results = [];

    for (const modelName of modelsToTest) {
      try {
        const startTime = Date.now();
        
        const chat = {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        };

        const response = await env.AI.run(modelName, chat);
        const endTime = Date.now();

        results.push({
          model: modelName,
          status: 'success',
          responseTime: endTime - startTime,
          inputs: chat,
          response: response,
          error: null
        });

      } catch (error) {
        results.push({
          model: modelName,
          status: 'error',
          responseTime: null,
          inputs: null,
          response: null,
          error: {
            message: error.message,
            stack: error.stack
          }
        });
      }
    }

    return Response.json({
      systemPrompt,
      userPrompt,
      totalModels: modelsToTest.length,
      successCount: results.filter(r => r.status === 'success').length,
      errorCount: results.filter(r => r.status === 'error').length,
      results
    });
  }
};