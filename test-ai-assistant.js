#!/usr/bin/env node

/**
 * Standalone AI Assistant Test Script
 * Tests the dynamic tool discovery and execution system
 */

const axios = require('axios');
const readline = require('readline');

// Configuration
const WORKER_URL = 'https://simple-ai-assistant.travis-522.workers.dev';
const API_BASE = 'http://0.0.0.0:3700';
const AUTH_TOKEN = 'bearer tada-ai-2024';

// Session cookies for authentication
let sessionCookies = '';

class AIAssistant {
  constructor() {
    this.availableTools = [];
    this.conversationHistory = [];
    this.lastTokenUsage = null;
    this.totalTokenUsage = { input: 0, output: 0, total: 0 };
    this.lastToolCall = null;
    this.authenticated = false;
    this.loadDiscoveryTools();
  }

  loadDiscoveryTools() {
    const self = this; // Capture instance reference for closures
    // Essential meta tools - always available (4 core tools)
    this.availableTools = [
      {
        name: 'get_available_tool_categories',
        description: 'List tool categories',
        parameters: {},
        implementation: async () => {
          const response = await axios.get(`${API_BASE}/api/tools`, {
            headers: { 
              'Cookie': sessionCookies,
              'Accept': 'application/json'
            }
          });
          return response.data;
        }
      },
      {
        name: 'get_tools_for_category', 
        description: 'Load tools from category',
        parameters: {
          category: { type: 'string', required: true, description: 'Category name' }
        },
        implementation: async ({ category }) => {
          const response = await axios.get(`${API_BASE}/api/tools/${category}`, {
            headers: { 
              'Cookie': sessionCookies,
              'Accept': 'application/json'
            }
          });
          const result = response.data;
          
          // Dynamically add discovered tools
          if (result.tools) {
            console.log(`🔍 Discovering ${result.tools.length} tools in category: ${category}`);
            result.tools.forEach(tool => {
              console.log(`📝 Adding tool: ${tool.name}`);
              self.availableTools.push({
                name: tool.name,
                description: tool.description,
                parameters: {}, // Keep empty for Mistral payload
                fullParameters: tool.parameters || {}, // Store full params separately
                implementation: async (params) => {
                  // Replace URL parameters like [id] with actual values from params
                  let endpoint = tool.endpoint;
                  if (params) {
                    Object.keys(params).forEach(key => {
                      endpoint = endpoint.replace(`[${key}]`, params[key]);
                    });
                  }
                  
                  // Debug: Check if we have session cookies
                  if (!sessionCookies) {
                    throw new Error('No session cookies available. Authentication may have failed.');
                  }
                  console.log('🍪 Using cookies:', sessionCookies.substring(0, 100) + '...');
                  
                  const config = {
                    method: tool.method || 'GET',
                    url: `${API_BASE}${endpoint}`,
                    headers: { 
                      'Cookie': sessionCookies,
                      'Content-Type': 'application/json',
                      'Accept': 'application/json'
                    }
                  };
                  
                  if (tool.method !== 'GET' && params) {
                    // For non-GET requests, filter out URL path parameters from body
                    const bodyParams = { ...params };
                    
                    // Remove URL path parameters (those that appear in [brackets] in endpoint)
                    const pathParamMatches = tool.endpoint.match(/\[([^\]]+)\]/g);
                    if (pathParamMatches) {
                      pathParamMatches.forEach(match => {
                        const paramName = match.slice(1, -1); // Remove [ and ]
                        delete bodyParams[paramName];
                      });
                    }
                    
                    config.data = bodyParams;
                  }
                  
                  try {
                    const apiResponse = await axios(config);
                    return apiResponse.data;
                  } catch (error) {
                    console.log(`❌ API call failed: ${error.response?.status} ${error.response?.statusText}`);
                    console.log(`❌ URL: ${config.url}`);
                    console.log(`❌ Headers: ${JSON.stringify(config.headers, null, 2)}`);
                    if (error.response?.data) {
                      console.log(`❌ Response: ${JSON.stringify(error.response.data, null, 2)}`);
                    }
                    throw new Error(`API call failed: ${error.response?.status} - ${error.response?.data?.error || error.message}`);
                  }
                }
              });
            });
            console.log(`🔧 Added ${result.tools.length} new tools: ${result.tools.map(t => t.name).join(', ')}`);
          }
          
          return result;
        }
      },
      {
        name: 'get_tool_parameters',
        description: 'Get tool parameters',
        parameters: {
          toolName: {
            type: 'string',
            required: true,
            description: 'Tool name'
          }
        },
        implementation: async (args) => {
          const tool = this.availableTools.find(t => t.name === args.toolName);
          if (!tool || !tool.fullParameters) {
            return { error: `Tool ${args.toolName} not found or has no parameters` };
          }
          return { 
            tool: args.toolName,
            parameters: tool.fullParameters
          };
        }
      },
      {
        name: 'end',
        description: 'Finish task',
        parameters: {},
        implementation: async (args) => {
          return { message: args.message || 'Task completed', completed: true, timestamp: new Date().toISOString() };
        }
      }
    ];
  }

  async authenticate() {
    console.log('🔐 Authenticating...');
    
    // Step 1: Get CSRF token
    const signinResponse = await axios.get(`${API_BASE}/api/auth/signin`, {
      maxRedirects: 0,
      validateStatus: () => true
    });
    const cookieArray = signinResponse.headers['set-cookie'];
    const cookies = cookieArray ? cookieArray.join('; ') : null;
    
    if (!cookies) {
      throw new Error('No cookies returned from signin');
    }
    
    const csrfMatch = cookies.match(/next-auth\.csrf-token=([^;%]+)/);
    
    if (!csrfMatch) {
      throw new Error(`Failed to get CSRF token. Cookies: ${cookies}`);
    }
    
    const csrfToken = decodeURIComponent(csrfMatch[1]);
    
    // Step 2: POST credentials using collected cookies to get session token  
    const authResponse = await axios.post(`${API_BASE}/api/auth/callback/credentials`, 
      `email=tada@meatspace.lol&password=stream shark palace mango&csrfToken=${csrfToken}`,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': cookies
        },
        maxRedirects: 0,
        validateStatus: () => true
      }
    );
    
    // Combine initial cookies with auth response cookies
    const authCookieArray = authResponse.headers['set-cookie'];
    if (authCookieArray) {
      const allCookies = [cookies, ...authCookieArray].join('; ');
      sessionCookies = allCookies;
      console.log('✅ Authentication successful');
      return true;
    }
    
    throw new Error(`Authentication failed. Status: ${authResponse.status}`);
  }

  buildSystemPrompt() {
    return `AI assistant for TADA project management. Execute user requests using tools.

You must follow this exact sequence: 1) get_available_tool_categories() 2) get_tools_for_category() 3) get_tool_parameters() 4) execute tool 5) end()

Available tools:
${this.availableTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

Call end() when finished.`;
  }

  async callAI(userMessage) {
    // Auto-manage context before AI call
    const autoManageResult = await this.availableTools.find(t => t.name === 'auto_manage_context')
      ?.implementation({ max_tokens: 8000, target_tokens: 4000 });
    
    if (autoManageResult?.triggered === 'auto') {
      console.log(`🗜️  Auto-compressed context: ${autoManageResult.estimated_tokens_before} → ${autoManageResult.estimated_tokens_after} tokens`);
    }

    const messages = [
      { role: 'system', content: this.buildSystemPrompt() },
      ...this.conversationHistory,
      { role: 'user', content: userMessage.trim() }
    ];

    console.log(`🤖 Calling AI with ${this.availableTools.length} available tools...`);
    console.log(`📋 Available tools: ${this.availableTools.map(t => t.name).join(', ')}`);
    console.log(`📊 Context size: ~${Math.floor(JSON.stringify(messages).length / 4)} tokens`);
    
    try {
      const requestPayload = {
        messages,
        tools: this.availableTools.map(tool => {
          // Only send parameters for meta tools, strip for API tools to save space
          const isMeta = ['get_available_tool_categories', 'get_tools_for_category', 'get_tool_parameters', 'end'].includes(tool.name);
          return {
            name: tool.name,
            description: tool.description,
            parameters: isMeta ? (tool.fullParameters || tool.parameters || {}) : {}
          };
        }),
        model: '@cf/mistralai/mistral-small-3.1-24b-instruct'
      };
      
      console.log(`🔥 SENDING REQUEST TO WORKER:`);
      const fs = require('fs');
      fs.writeFileSync(`/tmp/failing-request-${Date.now()}.json`, JSON.stringify(requestPayload, null, 2));
      console.log(`💾 Request saved to /tmp/failing-request-${Date.now()}.json`);
      console.log(`📏 Request size: ${JSON.stringify(requestPayload).length} chars`);
      
      const response = await axios.post(WORKER_URL, requestPayload, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': AUTH_TOKEN
        }
      });
      return response.data;
    } catch (error) {
      console.log('❌ AI Worker error:', error.response?.status, error.message);
      if (error.response?.data) {
        console.log('❌ AI details:', JSON.stringify(error.response.data, null, 2));
      }
      throw error;
    }

    const result = response.data;
    
    if (!result.success) {
      throw new Error(`AI request failed: ${result.error}`);
    }

    // Store token usage statistics if available
    if (result.usage) {
      this.lastTokenUsage = {
        input_tokens: result.usage.input_tokens,
        output_tokens: result.usage.output_tokens,
        total_tokens: result.usage.total_tokens,
        timestamp: new Date().toISOString()
      };
      
      // Update running totals
      this.totalTokenUsage.input += result.usage.input_tokens || 0;
      this.totalTokenUsage.output += result.usage.output_tokens || 0;
      this.totalTokenUsage.total += result.usage.total_tokens || 0;
      
      console.log(`📊 Token usage: ${result.usage.input_tokens} in, ${result.usage.output_tokens} out, ${result.usage.total_tokens} total`);
      console.log(`📈 Session totals: ${this.totalTokenUsage.total} total tokens`);
    }

    return result;
  }

  async executeToolCall(toolCall) {
    console.log(`🔧 Executing tool: ${toolCall.name}`, toolCall.arguments);
    
    // Track last tool call for retry functionality
    this.lastToolCall = toolCall;
    
    const tool = this.availableTools.find(t => t.name === toolCall.name);
    if (!tool) {
      throw new Error(`Tool ${toolCall.name} not found`);
    }

    try {
      const result = await tool.implementation(toolCall.arguments || {});
      console.log(`✅ Tool result:`, typeof result === 'object' ? JSON.stringify(result, null, 2) : result);
      
      // Check if result indicates failure
      if (result && result.error) {
        console.warn(`⚠️  Tool returned error: ${result.error}`);
      }
      
      return result;
    } catch (error) {
      console.error(`❌ Tool execution error:`, error.message);
      throw error;
    }
  }

  async processUserMessage(userMessage) {
    console.log(`\n👤 User: ${userMessage}`);
    
    // Auto-authenticate if not already authenticated
    if (!this.authenticated) {
      console.log('🔐 Auto-authenticating...');
      await this.authenticate();
      this.authenticated = true;
      console.log('✅ Ready to process requests');
    }
    
    try {
      // Get AI response
      const aiResult = await this.callAI(userMessage);
      
      // Add user message to history
      this.conversationHistory.push({ role: 'user', content: userMessage });
      
      // Process tool calls if any
      if (aiResult.tool_calls && aiResult.tool_calls.length > 0) {
        for (const toolCall of aiResult.tool_calls) {
          const toolResult = await this.executeToolCall(toolCall);
          
          // Check if tool returned an error
          if (toolResult && toolResult.error) {
            console.log(`⚠️  Tool ${toolCall.name} returned error: ${toolResult.error}`);
            
            // Add error to conversation and ask AI to handle it
            this.conversationHistory.push({
              role: 'assistant', 
              content: `I tried to use ${toolCall.name} but got an error: ${toolResult.error}. I need to handle this error or try a different approach.`
            });
            
            // Continue conversation with error context
            const retryResult = await this.callAI(`The ${toolCall.name} tool failed with error: ${toolResult.error}. Please either retry with correct parameters, use a different tool, or call the end tool if the task cannot be completed.`);
            
            // Process any retry tool calls
            if (retryResult.tool_calls && retryResult.tool_calls.length > 0) {
              return await this.processUserMessage(`Handle the error from ${toolCall.name}: ${toolResult.error}`);
            }
            
            continue;
          }
          
          // Add successful tool execution to conversation
          // For meta tools with massive responses, truncate. For API tools, keep full results
          let responseText;
          if (toolCall.name === 'get_tools_for_category' && toolResult.tools) {
            // For tool category results, just note success without full definitions (they're available as tools)
            responseText = `I loaded ${toolResult.tools.length} tools from ${toolResult.category}. Tools: ${toolResult.tools.map(t => t.name).join(', ')}`;
          } else if (toolCall.name === 'get_available_tool_categories' && toolResult.categories) {
            // Keep full category list but omit other details
            responseText = `I used ${toolCall.name} and got: {"categories":${JSON.stringify(toolResult.categories)}}`;
          } else {
            // Keep full results for actual API calls
            responseText = `I used ${toolCall.name} and got: ${JSON.stringify(toolResult)}`;
          }
          
          this.conversationHistory.push({
            role: 'assistant',
            content: responseText
          });
          
          // Check if this was the 'end' tool
          if (toolCall.name === 'end') {
            console.log(`\n🤖 Assistant: ${toolResult.message}`);
            return toolResult.message;
          }
        }
        
        // Continue conversation after all tools are executed - keep original context
        console.log(`🔄 Continuing with ${this.availableTools.length} total tools available`);
        console.log(`📋 Available tools: ${this.availableTools.map(t => t.name).join(', ')}`);
        const followUpResult = await this.callAI(`Continue executing the original request: "${userMessage}". Use the tools you now have available to complete ALL remaining steps.`);
        
        // Handle follow-up tool calls recursively 
        if (followUpResult.tool_calls && followUpResult.tool_calls.length > 0) {
          return await this.processUserMessage(`Continue executing: "${userMessage}"`);
        } else if (followUpResult.response) {
          console.log(`\n🤖 Assistant: ${followUpResult.response}`);
          this.conversationHistory.push({ role: 'assistant', content: followUpResult.response });
          return followUpResult.response;
        } else {
          // If no response and no tool calls, force continuation
          return await this.processUserMessage(`Complete the remaining steps for: "${userMessage}"`);
        }
      } else if (aiResult.response) {
        console.log(`\n🤖 Assistant: ${aiResult.response}`);
        this.conversationHistory.push({ role: 'assistant', content: aiResult.response });
        return aiResult.response;
      }
      
    } catch (error) {
      console.error(`❌ Error:`, error.message);
      return `Sorry, I encountered an error: ${error.message}`;
    }
  }
}

async function main() {
  console.log('🚀 Starting AI Assistant Test Script...\n');
  
  const assistant = new AIAssistant();
  
  try {
    // Test query
    const testQuery = process.argv[2] || "How many tasks do I have?";
    console.log('💬 Testing with query:', testQuery);
    
    const result = await assistant.processUserMessage(testQuery);
    console.log('\n✅ Test completed');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { AIAssistant };