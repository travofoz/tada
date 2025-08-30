export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle simple query parameter testing (like your example)
    if (path === '/' || path === '/test') {
      const systemPrompt = url.searchParams.get('system') || 'You are a helpful assistant.';
      const userPrompt = url.searchParams.get('user') || 'Hello';
      const modelName = url.searchParams.get('model') || '@cf/meta/llama-3.1-8b-instruct';

      try {
        const chat = {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        };

        const response = await env.AI.run(modelName, chat);
        return Response.json([{
          model: modelName,
          inputs: chat, 
          response: response
        }]);

      } catch (error) {
        return Response.json({
          error: error.message,
          model: modelName
        });
      }
    }

    // Test all OSS models you mentioned
    if (path === '/test-all') {
      const systemPrompt = url.searchParams.get('system') || 'You are a helpful assistant.';
      const userPrompt = url.searchParams.get('user') || 'What is an apple?';
      
      const modelsToTest = [
        '@cf/openai/gpt-oss-20b',
        '@cf/openai/gpt-oss-120b', 
        '@cf/meta/llama-3.1-8b-instruct',
        '@cf/mistralai/mistral-7b-instruct-v0.2',
        '@cf/google/gemma-7b-it'
      ];

      const results = [];
      
      for (const modelName of modelsToTest) {
        try {
          const chat = {
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ]
          };

          const response = await env.AI.run(modelName, chat);
          results.push({
            model: modelName,
            status: 'success',
            inputs: chat,
            response: response
          });

        } catch (error) {
          results.push({
            model: modelName,
            status: 'error', 
            error: error.message
          });
        }
      }

      return Response.json(results);
    }

    return Response.json({ error: 'Use /?system=X&user=Y or /test-all' });
  }
};