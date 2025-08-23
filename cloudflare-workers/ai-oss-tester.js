export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Use POST with JSON body' }, { status: 405 });
    }

    try {
      const body = await request.json();
      const { system, user, models } = body;

      if (!system || !user) {
        return Response.json({ error: 'system and user prompts required' }, { status: 400 });
      }

      // Default OSS models to test if none specified
      const modelsToTest = models || [
        '@cf/openai/gpt-oss-20b',
        '@cf/openai/gpt-oss-120b',
        '@cf/meta/llama-3.1-8b-instruct',
        '@cf/mistralai/mistral-7b-instruct-v0.2',
        '@cf/google/gemma-7b-it',
        '@cf/qwen/qwen1.5-14b-chat'
      ];

      const results = [];

      for (const modelName of modelsToTest) {
        const startTime = Date.now();
        
        try {
          const chat = {
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user }
            ]
          };

          const response = await env.AI.run(modelName, chat);
          
          results.push({
            model: modelName,
            status: 'success',
            responseTime: Date.now() - startTime,
            response: response.response || response,
            usage: response.usage || null
          });

        } catch (error) {
          results.push({
            model: modelName,
            status: 'error',
            responseTime: Date.now() - startTime,
            error: error.message
          });
        }
      }

      return Response.json({
        prompts: { system, user },
        results,
        summary: {
          total: results.length,
          successful: results.filter(r => r.status === 'success').length,
          failed: results.filter(r => r.status === 'error').length
        }
      });

    } catch (error) {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }
  }
};