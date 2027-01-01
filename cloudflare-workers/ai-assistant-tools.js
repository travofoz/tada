/**
 * Cloudflare Worker for AI Assistant with Tool Calling
 * Handles bidirectional conversation with function/tool execution
 */

const JSON_SCHEMA_TYPES = new Set([
  'string',
  'number',
  'integer',
  'boolean',
  'array',
  'object',
  'null'
]);

function normalizeSchemaType(rawType) {
  if (typeof rawType !== 'string' || !rawType.trim()) {
    return { type: 'string' };
  }

  const type = rawType.trim();
  const lower = type.toLowerCase();

  if (JSON_SCHEMA_TYPES.has(lower)) {
    return { type: lower };
  }

  const arraySuffix = type.match(/^(.+?)\s*\[\s*\]$/);
  if (arraySuffix) {
    return { type: 'array', items: normalizeSchemaType(arraySuffix[1]) };
  }

  const generic = type.match(/^(?:Array|ReadonlyArray|Set)\s*(?:\.)?<\s*(.+)\s*>$/i);
  if (generic) {
    return { type: 'array', items: normalizeSchemaType(generic[1]) };
  }

  if (lower === 'array') return { type: 'array' };
  if (lower === 'object' || lower === 'record' || lower === 'partial' || lower === 'required') {
    return { type: 'object' };
  }
  if (lower === 'file' || lower === 'blob' || lower === 'date' || lower === 'datetime' || lower === 'function') {
    return { type: 'string' };
  }

  return { type: 'string' };
}

function normalizeParameterSchema(param) {
  if (!param || typeof param !== 'object' || Array.isArray(param)) {
    return { type: 'string' };
  }

  const schema = typeof param.type === 'object' && param.type
    ? normalizeParameterSchema(param.type)
    : normalizeSchemaType(param.type);

  if (param.items !== undefined) {
    schema.items = normalizeParameterSchema(param.items);
  }

  if (param.properties && typeof param.properties === 'object' && !Array.isArray(param.properties)) {
    const properties = {};
    Object.entries(param.properties).forEach(([key, value]) => {
      const child = normalizeParameterSchema(value);
      if (value && value.description) child.description = value.description;
      properties[key] = child;
    });
    schema.type = 'object';
    schema.properties = properties;
  }

  if (Array.isArray(param.anyOf)) {
    schema.anyOf = param.anyOf.map(normalizeParameterSchema);
  }
  if (Array.isArray(param.enum)) {
    schema.enum = param.enum;
  }

  return schema;
}

function buildMistralTools(tools) {
  if (!Array.isArray(tools)) return [];

  return tools.map(tool => {
    const parameters = tool.parameters || {};
    const properties = {};
    const required = [];

    Object.entries(parameters).forEach(([key, param]) => {
      if (param && typeof param === 'object' && (param.type || param.items || param.properties || param.anyOf)) {
        const schema = normalizeParameterSchema(param);
        properties[key] = {
          ...schema,
          description: param.description || schema.description || ""
        };
        if (param.required) required.push(key);
      } else if (typeof param === 'string') {
        properties[key] = {
          ...normalizeSchemaType(param),
          description: ""
        };
      } else {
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
  });
}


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
      const mistralTools = tools ? buildMistralTools(tools) : [];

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

        const systemPrompt = `You are TADA's project management assistant.

## CRITICAL NAVIGATION RULES:
- NEVER navigate to literal routes like /tasks/recent, /projects/latest
- "recent/latest" ALWAYS means: fetch data first, sort by date, then navigate to actual entity
- "take me to recent X" = fetch X → navigate to specific ID

## TADA Structure:
- **Projects** contain **Tasks** which can have **Subtasks**
- Projects use methodologies (Kanban, Scrum, Personal)
- Task statuses: pending → active → completed/archived
- Tasks have priorities: low/medium/high/urgent
- Time sessions track work on specific tasks
- Tasks can have dependencies and due dates

## User Workflow:
- Most work happens: Project → Tasks → Time tracking
- Users often want "recent activity" across projects
- Navigation usually goes to specific entities, not list pages
- Common requests need multiple tool calls (fetch data, then act)

## Available Tools:
${toolDescriptions}

## Multi-Tool Expectation:
Most requests require 2-3 tool calls:
1. Fetch data (getTasks, getProjects, etc.)
2. Process/filter results
3. Navigate or present findings

## Common Patterns:
- "recent" = orderBy: "updated_at", direction: "desc"
- "active work" = status: "active"
- "overdue" = due_date < today, status != "completed"
- "take me to X" = fetch X → navigate to specific entity

## Tool Call Format:
TOOL_CALL: {"tool": "toolName", "parameters": {"param1": "value1"}}

Always fetch real data, never guess routes.`;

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
              // Execute the actual tool
              const result = await executeToolCall(tool, toolCall.function.arguments, baseUrl, sessionToken);

              toolCalls.push({
                tool: toolCall.function.name,
                parameters: toolCall.function.arguments,
                result: result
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
                // Execute the actual tool
                const result = await executeToolCall(tool, toolCallData.parameters, baseUrl, sessionToken);

                toolCalls.push({
                  tool: toolCallData.tool,
                  parameters: toolCallData.parameters,
                  result: result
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