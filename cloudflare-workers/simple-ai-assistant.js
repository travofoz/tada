/**
 * Simple AI Assistant Worker - Just middleware for Mistral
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
      const { messages, tools, model } = body;

      // Simple validation
      if (!messages || !Array.isArray(messages)) {
        return Response.json({ error: 'Messages array required' }, { 
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Convert tools to Mistral format if provided
      const mistralTools = tools ? buildMistralTools(tools) : [];

      // Use Mistral with proper tool format - dynamic max_tokens
      const inputSize = JSON.stringify(messages).length;
      const estimatedInputTokens = Math.floor(inputSize / 4);
      const maxOutputTokens = Math.max(256, 128000 - estimatedInputTokens - 1000); // Leave buffer
      
      const requestPayload = {
        messages: messages,
        temperature: 0.3,
        max_tokens: maxOutputTokens
      };

      // Only add tools if they exist and are properly formatted
      if (mistralTools.length > 0) {
        requestPayload.tools = mistralTools;
      }

      // Choose model - default to Mistral for tool calling, allow override
      const selectedModel = model || '@cf/mistralai/mistral-small-3.1-24b-instruct';
      
      // Debug payload size and log complete request
      const payloadSize = JSON.stringify(requestPayload).length;
      console.log(`🔍 Input tokens: ${estimatedInputTokens}, Max output: ${maxOutputTokens}`);
      console.log(`🔍 Payload size: ${payloadSize} chars, ~${Math.floor(payloadSize / 4)} tokens`);
      console.log(`🔍 Messages count: ${requestPayload.messages.length}`);
      console.log(`🔍 Tools count: ${requestPayload.tools?.length || 0}`);
      console.log(`🔍 COMPLETE REQUEST:`, JSON.stringify(requestPayload, null, 2));
      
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