/**
 * Cloudflare Worker for AI Assistant with Tool Calling
 * Handles bidirectional conversation with function/tool execution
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
      const { messages, tools, baseUrl, sessionToken } = body;

      if (!messages || !Array.isArray(messages)) {
        return Response.json({ error: 'Messages array required' }, { 
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Convert tools to Mistral function format if provided
      const mistralTools = tools ? tools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: {
            type: 'object',
            properties: tool.parameters,
            required: Object.entries(tool.parameters)
              .filter(([key, param]) => param.required)
              .map(([key]) => key)
          }
        }
      })) : [];

      // Get AI response using Mistral with proper tool support
      const aiResponse = await env.AI.run('@cf/mistralai/mistral-small-3.1-24b-instruct', {
        messages,
        tools: mistralTools,
        temperature: 0.3,
        max_tokens: 1000
      });

      let response = aiResponse.response;
      let toolCalls = [];

      // Check if Mistral returned tool calls
      if (aiResponse.tool_calls && Array.isArray(aiResponse.tool_calls)) {
        for (const toolCall of aiResponse.tool_calls) {
          if (toolCall.function && tools) {
            const tool = tools.find(t => t.name === toolCall.function.name);
            if (tool) {
              // Execute the tool
              const toolResult = await executeToolCall(tool, toolCall.function.arguments, baseUrl, sessionToken);
              toolCalls.push({
                tool: toolCall.function.name,
                parameters: toolCall.function.arguments,
                result: toolResult
              });
            }
          }
        }
      }

      // If we have tool results, get AI interpretation
      if (toolCalls.length > 0) {
        const toolResultsMessage = toolCalls.map(tc => 
          `Tool ${tc.tool} executed with parameters ${JSON.stringify(tc.parameters)} and returned: ${JSON.stringify(tc.result, null, 2)}`
        ).join('\n\n');

        const interpretationMessages = [
          ...messages,
          { role: 'assistant', content: response || 'I used some tools to help you.' },
          { role: 'system', content: `Tool results:\n${toolResultsMessage}\n\nPlease provide a helpful summary of these results for the user. Be concise and actionable.` }
        ];

        const interpretationResponse = await env.AI.run('@cf/mistralai/mistral-small-3.1-24b-instruct', {
          messages: interpretationMessages,
          temperature: 0.3,
          max_tokens: 800
        });

        response = interpretationResponse.response;
      }

      return Response.json({
        success: true,
        response: response,
        toolCalls: toolCalls,
        model: '@cf/openai/gpt-oss-120b'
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
  },
};

async function executeToolCall(tool, parameters, baseUrl, sessionToken) {
  try {
    const endpoint = getToolEndpoint(tool.name, parameters);
    const url = `${baseUrl}${endpoint}`;
    
    const fetchOptions = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}` // Pass through user session
      }
    };

    // Determine HTTP method and body based on tool
    switch (tool.name) {
      case 'getProjects':
      case 'getTasks':
      case 'searchContent':
        fetchOptions.method = 'GET';
        break;
      
      case 'createQuickTask':
        fetchOptions.method = 'POST';
        fetchOptions.body = JSON.stringify(parameters);
        break;
        
      case 'navigateToProject':
        // This is a client-side action, return navigation instruction
        return {
          action: 'navigate',
          url: `/projects/${parameters.projectId}`,
          message: `Navigate to project ${parameters.projectId}`
        };
        
      default:
        throw new Error(`Unknown tool: ${tool.name}`);
    }

    const response = await fetch(url, fetchOptions);
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;

  } catch (error) {
    return {
      error: true,
      message: error.message
    };
  }
}

function getToolEndpoint(toolName, parameters) {
  switch (toolName) {
    case 'getProjects':
      const projectParams = new URLSearchParams();
      Object.entries(parameters).forEach(([key, value]) => {
        if (value !== undefined) projectParams.set(key, value.toString());
      });
      return `/api/projects?${projectParams}`;
      
    case 'getTasks':
      const taskParams = new URLSearchParams();
      Object.entries(parameters).forEach(([key, value]) => {
        if (value !== undefined) taskParams.set(key, value.toString());
      });
      return `/api/tasks?${taskParams}`;
      
    case 'createQuickTask':
      return `/api/tasks`;
      
    case 'searchContent':
      const searchParams = new URLSearchParams({
        q: parameters.query,
        type: parameters.type || 'all'
      });
      return `/api/search?${searchParams}`;
      
    default:
      throw new Error(`No endpoint mapping for tool: ${toolName}`);
  }
}