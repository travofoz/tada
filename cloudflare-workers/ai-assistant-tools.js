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

      // Validate and clean messages
      const cleanMessages = messages
        .filter(msg => msg && msg.role && msg.content && typeof msg.content === 'string' && msg.content.trim().length > 0)
        .map(msg => ({
          role: msg.role,
          content: msg.content.trim()
        }));

      if (cleanMessages.length === 0) {
        return Response.json({ error: 'No valid messages found' }, { 
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Convert tools to exact Mistral function format
      const mistralTools = tools ? tools.map(tool => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: {
            type: "object",
            properties: tool.parameters,
            required: Object.entries(tool.parameters)
              .filter(([key, param]) => param.required)
              .map(([key]) => key)
          }
        }
      })) : [];

      // Prepare request payload exactly as documented
      const requestPayload = {
        messages: messages,
        temperature: 0.3,
        max_tokens: 1000
      };

      // Only add tools if they exist
      if (mistralTools.length > 0) {
        requestPayload.tools = mistralTools;
      }

      // Add system message with tool instructions
      let enhancedMessages = [...messages];
      
      if (mistralTools.length > 0) {
        const toolDescriptions = mistralTools.map(tool => 
          `- ${tool.function.name}: ${tool.function.description} (params: ${Object.keys(tool.function.parameters.properties).join(', ')})`
        ).join('\n');

        const systemPrompt = `You are a helpful AI assistant for TADA project management. You have access to these tools:

${toolDescriptions}

When users ask for something that requires a tool, respond with exactly this format:
TOOL_CALL: {"tool": "toolName", "parameters": {"param1": "value1"}}

Examples:
- "Show me my most recent project" -> TOOL_CALL: {"tool": "getProjects", "parameters": {"limit": 1, "orderBy": "created_at", "direction": "desc"}}
- "Take me to project ABC123" -> TOOL_CALL: {"tool": "navigateToProject", "parameters": {"projectId": "ABC123"}}`;

        // Replace or add system message
        if (enhancedMessages[0]?.role === 'system') {
          enhancedMessages[0] = { role: 'system', content: systemPrompt };
        } else {
          enhancedMessages.unshift({ role: 'system', content: systemPrompt });
        }
      }

      // Try Mistral with tools first, fallback to manual instruction if needed
      let aiResponse;
      try {
        if (mistralTools.length > 0) {
          // Use Mistral with proper function calling
          aiResponse = await env.AI.run('@cf/mistralai/mistral-small-3.1-24b-instruct', {
            messages: cleanMessages,
            tools: mistralTools,
            temperature: 0.3
          });
        } else {
          // No tools, just regular chat
          aiResponse = await env.AI.run('@cf/mistralai/mistral-small-3.1-24b-instruct', {
            messages: cleanMessages,
            temperature: 0.3
          });
        }
      } catch (mistralError) {
        console.error('Mistral error:', mistralError);
        // Fallback to Llama with manual tool calling
        aiResponse = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: enhancedMessages
        });
      }

      let response = aiResponse.response;
      let toolCalls = [];

      // Check if Mistral returned proper tool calls first
      if (aiResponse.tool_calls && Array.isArray(aiResponse.tool_calls)) {
        for (const toolCall of aiResponse.tool_calls) {
          if (toolCall.function && tools) {
            const tool = tools.find(t => t.name === toolCall.function.name);
            if (tool) {
              // MOCK THE TOOL EXECUTION
              let mockResult;
              if (toolCall.function.name === 'getProjects') {
                mockResult = {
                  projects: [
                    {
                      id: 'proj_12345',
                      name: 'TADA AI Assistant Project', 
                      description: 'Building AI-powered project management',
                      created_at: '2025-01-23T10:00:00Z',
                      status: 'active',
                      task_count: 15
                    }
                  ],
                  total: 1
                };
              } else if (toolCall.function.name === 'navigateToProject') {
                mockResult = {
                  action: 'navigate',
                  url: `/projects/${toolCall.function.arguments.projectId}`,
                  message: `Navigating to project ${toolCall.function.arguments.projectId}`
                };
              } else {
                mockResult = { success: true, message: `Executed ${toolCall.function.name}` };
              }

              toolCalls.push({
                tool: toolCall.function.name,
                parameters: toolCall.function.arguments,
                result: mockResult
              });
            }
          }
        }
      }
      // Fallback: Check for TOOL_CALL: pattern (Llama format)
      else if (response && typeof response === 'string' && response.includes('TOOL_CALL:')) {
        const toolCallMatch = response.match(/TOOL_CALL:\s*(\{.*?\})/);
        if (toolCallMatch) {
          try {
            const toolCallData = JSON.parse(toolCallMatch[1]);
            if (toolCallData.tool && toolCallData.parameters && tools) {
              const tool = tools.find(t => t.name === toolCallData.tool);
              if (tool) {
                // MOCK THE TOOL EXECUTION
                let mockResult;
                if (toolCallData.tool === 'getProjects') {
                  mockResult = {
                    projects: [
                      {
                        id: 'proj_12345',
                        name: 'TADA AI Assistant Project',
                        description: 'Building AI-powered project management', 
                        created_at: '2025-01-23T10:00:00Z',
                        status: 'active',
                        task_count: 15
                      }
                    ],
                    total: 1
                  };
                } else if (toolCallData.tool === 'navigateToProject') {
                  mockResult = {
                    action: 'navigate',
                    url: `/projects/${toolCallData.parameters.projectId}`,
                    message: `Navigating to project ${toolCallData.parameters.projectId}`
                  };
                } else {
                  mockResult = { success: true, message: `Executed ${toolCallData.tool}` };
                }

                toolCalls.push({
                  tool: toolCallData.tool,
                  parameters: toolCallData.parameters,
                  result: mockResult
                });
              }
            }
          } catch (e) {
            console.error('JSON parse error:', e);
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
          temperature: 0.3
        });

        response = interpretationResponse.response;
      }

      return Response.json({
        success: true,
        response: response,
        toolCalls: toolCalls,
        model: '@cf/mistralai/mistral-small-3.1-24b-instruct'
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