export default {
  async fetch(request, env) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };

    // Handle preflight OPTIONS request
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response('POST only', { 
        status: 405,
        headers: corsHeaders
      });
    }

    // Basic auth check
    const authHeader = request.headers.get('Authorization');
    const expectedAuth = env.AUTH_SECRET || 'bearer secret123';
    
    if (!authHeader || authHeader !== expectedAuth) {
      return new Response('Unauthorized', { 
        status: 401,
        headers: corsHeaders
      });
    }

    try {
      const { model, messages, input, prompt, ...otherParams } = await request.json();
      
      if (!model) {
        return Response.json({ error: 'model required' }, { headers: corsHeaders });
      }

      // Smart input format handling based on model type
      let params = { ...otherParams };

      if (model.includes('gpt-oss')) {
        // OSS models expect "input" parameter
        if (messages && messages.length > 0) {
          // Convert messages to simple input string
          const userMessage = messages.find(m => m.role === 'user')?.content || '';
          params.input = userMessage;
        } else if (input) {
          params.input = input;
        } else if (prompt) {
          params.input = prompt;
        } else {
          return Response.json({ error: 'OSS models require input, messages, or prompt' }, { headers: corsHeaders });
        }
      } else {
        // Most other models support messages format
        if (messages) {
          params.messages = messages;
        } else if (input || prompt) {
          params.messages = [
            { role: 'user', content: input || prompt }
          ];
        } else {
          return Response.json({ error: 'messages, input, or prompt required' }, { headers: corsHeaders });
        }
      }

      const response = await env.AI.run(model, params);
      
      return Response.json({
        success: true,
        model,
        params: Object.keys(params),
        response
      }, { headers: corsHeaders });

    } catch (error) {
      return Response.json({ 
        success: false,
        error: error.message,
        stack: error.stack
      }, { headers: corsHeaders });
    }
  }
};