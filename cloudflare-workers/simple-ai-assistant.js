/**
 * Simple AI Assistant Worker - Just middleware for Mistral
 */

export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // Authentication check
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || authHeader !== 'bearer tada-ai-2024') {
      return Response.json({ error: 'Unauthorized' }, { 
        status: 401,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { 
        status: 405,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    try {
      const body = await request.json();
      const { messages, tools, model } = body;

      // Simple validation
      if (!messages || !Array.isArray(messages)) {
        return Response.json({ error: 'Messages array required' }, { 
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Convert tools to Mistral format if provided  
      const mistralTools = tools ? tools.map(tool => {
        const parameters = tool.parameters || {};
        const properties = {};
        const required = [];

        // Convert parameter format
        Object.entries(parameters).forEach(([key, param]) => {
          if (typeof param === 'object' && param.type) {
            properties[key] = {
              type: param.type,
              description: param.description || ""
            };
            if (param.required) {
              required.push(key);
            }
          } else {
            // Fallback for simple parameter definitions
            properties[key] = { type: "string" };
          }
        });

        return {
          type: "function",
          function: {
            name: tool.name,
            description: tool.description,
            parameters: {
              type: "object",
              properties: properties,
              required: required
            }
          }
        };
      }) : [];

      // Use Mistral with proper tool format
      const requestPayload = {
        messages: messages,
        temperature: 0.3,
        max_tokens: 1000
      };

      // Only add tools if they exist and are properly formatted
      if (mistralTools.length > 0) {
        requestPayload.tools = mistralTools;
      }

      // Choose model - default to Mistral for tool calling, allow override
      const selectedModel = model || '@cf/mistralai/mistral-small-3.1-24b-instruct';
      const aiResponse = await env.AI.run(selectedModel, requestPayload);

      return Response.json({
        success: true,
        response: aiResponse.response,
        tool_calls: aiResponse.tool_calls || [],
        model: selectedModel
      }, {
        headers: { 'Access-Control-Allow-Origin': '*' }
      });

    } catch (error) {
      console.error('AI Assistant error:', error);
      return Response.json({
        success: false,
        error: error.message,
        stack: error.stack
      }, {
        status: 500,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }
  }
};