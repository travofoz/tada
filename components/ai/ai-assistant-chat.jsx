'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, Send, Brain, ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

export function AIAssistantChat({ isOpen, onClose }) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [availableTools, setAvailableTools] = useState([])
  const toolsRef = useRef([])
  const router = useRouter()
  const { data: session } = useSession()
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load tools dynamically based on context
  const loadTools = async () => {
    try {
      // Start with discovery tools
      const discoveryTools = [
        {
          name: 'get_available_tool_categories',
          description: 'Get list of available tool categories',
          parameters: {},
          implementation: async () => {
            const response = await fetch('/api/tools')
            return response.json()
          }
        },
        {
          name: 'get_tools_for_category', 
          description: 'Get tools for a specific category',
          parameters: {
            category: { type: 'string', required: true, description: 'Tool category name' }
          },
          implementation: async ({ category }) => {
            const response = await fetch(`/api/tools/${category}`)
            const result = await response.json()
            
            // Add the discovered tools to availableTools for next AI call
            if (result.tools) {
              const newTools = result.tools.map(tool => ({
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters || {},
                implementation: async (params) => {
                  const apiResponse = await fetch(tool.endpoint, {
                    method: tool.method || 'GET',
                    headers: { 'Content-Type': 'application/json' },
                    body: tool.method !== 'GET' ? JSON.stringify(params) : undefined
                  })
                  return apiResponse.json()
                }
              }))
              
              // Add new tools to state and ref
              setAvailableTools(prev => {
                const existingNames = prev.map(t => t.name)
                const uniqueNewTools = newTools.filter(t => !existingNames.includes(t.name))
                const updatedTools = [...prev, ...uniqueNewTools]
                toolsRef.current = updatedTools
                return updatedTools
              })
              
              console.log(`🔧 Added ${result.tools.length} new tools: ${result.tools.map(t => t.name).join(', ')}`)
            }
            
            return result
          }
        },
        {
          name: 'get_ui_tools_for_route',
          description: 'Get UI tools available for current route',
          parameters: {
            route: { type: 'string', required: true, description: 'Route path' }
          },
          implementation: async ({ route }) => {
            const response = await fetch(`/api/tools/ui${route}`)
            return response.json()
          }
        },
        // Navigation tool
        {
          name: 'navigate_to_route',
          description: 'Navigate to application route. Use routes from get_available_tool_categories response.',
          parameters: {
            path: { type: 'string', required: true, description: 'Route path from available routes list' }
          },
          implementation: async ({ path }) => {
            router.push(path)
            return { success: true, navigated_to: path }
          }
        },
        // Meta tools - inline functions
        {
          name: 'wait_timer',
          description: 'Wait for specified duration before continuing',
          parameters: {
            seconds: { type: 'number', required: true, description: 'Duration to wait' },
            reason: { type: 'string', required: false, description: 'Reason for waiting' }
          },
          implementation: async ({ seconds = 1, reason = 'timing' }) => {
            const duration = Math.min(Math.max(seconds, 0.1), 10)
            const startTime = Date.now()
            
            await new Promise(resolve => setTimeout(resolve, duration * 1000))
            
            return {
              waited: duration,
              elapsed: (Date.now() - startTime) / 1000,
              reason,
              completed_at: new Date().toISOString()
            }
          }
        },
        {
          name: 'end',
          description: 'Signal completion of task with final message',
          parameters: {
            message: { type: 'string', required: true, description: 'Final completion message' }
          },
          implementation: async ({ message }) => {
            return { message, completed: true, timestamp: new Date().toISOString() }
          }
        }
      ]
      
      return discoveryTools
    } catch (error) {
      console.error('Failed to load tools:', error)
      return []
    }
  }


  const callCloudflareWorker = async (userMessage, previousMessages = []) => {
    // Load discovery tools if we don't have any tools yet
    let currentTools = toolsRef.current.length > 0 ? toolsRef.current : await loadTools();
    toolsRef.current = currentTools;
    
    console.log(`🔧 toolsRef has ${toolsRef.current.length} tools, using ${currentTools.length} tools:`, currentTools.map(t => t.name));
    
    setAvailableTools(currentTools);
    
    // Build conversation with system prompt for tools
    const systemPrompt = `STRICT TOOL USAGE RULES:
- ONLY use tools that exist in the available tools list
- NEVER invent or guess tool parameters  
- For navigation: Use routes and dynamic_routes from get_available_tool_categories
- Dynamic routes require real data: /projects/[id] needs actual project ID

WORKFLOW:
1. get_available_tool_categories (gets routes + dynamic_routes + categories)
2. get_tools_for_category with relevant category if needed
3. Use discovered tools to get required data
4. For dynamic routes: replace {id} with actual ID from data
5. navigate_to_route with final path
6. end with answer

Available tools: ${currentTools.map(t => t.name).join(', ')}`;

    // Clean messages - remove any extra fields that Mistral doesn't accept
    const cleanPreviousMessages = previousMessages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
    
    const messages = [
      { role: 'system', content: systemPrompt },
      ...cleanPreviousMessages,
      { role: 'user', content: userMessage.trim() }
    ];

    try {
      console.log('Calling worker with:', { messages, tools: currentTools.length });

      const response = await fetch('https://simple-ai-assistant.travis-522.workers.dev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'bearer tada-ai-2024'
        },
        body: JSON.stringify(
          userMessage.includes('gpt') ? {
            model: '@cf/openai/gpt-oss-120b',
            input: messages.map(m => `${m.role}: ${m.content}`).join('\n'),
            reasoning: { effort: "medium", summary: "auto" }
          } : {
            messages,
            tools: currentTools.map(tool => ({
              name: tool.name,
              description: tool.description,
              parameters: tool.parameters || {}
            })),
            model: '@cf/mistralai/mistral-small-3.1-24b-instruct',
            temperature: 0.0
          }
        )
      });

      const result = await response.json();
      console.log('Worker response:', result);
      
      if (!result.success) {
        throw new Error(result.error || 'AI request failed');
      }

      // Check if Mistral returned tool calls (Mistral format: direct name/arguments)
      if (result.tool_calls && Array.isArray(result.tool_calls) && result.tool_calls.length > 0) {
        console.log('Processing tool calls:', result.tool_calls);
        
        for (const toolCall of result.tool_calls) {
          if (toolCall.name) {
            let tool = currentTools.find(t => t.name === toolCall.name);
            if (tool) {
              console.log(`🔧 Executing tool: ${toolCall.name}`, toolCall.arguments);
              
              const toolResult = await tool.implementation(toolCall.arguments || {});
              console.log('✅ Tool result:', typeof toolResult === 'object' ? JSON.stringify(toolResult, null, 2) : toolResult);
              
              // Update currentTools with newly discovered tools from ref
              currentTools = [...toolsRef.current];
              
              // Handle navigation tools (if any exist)
              if (toolCall.name.startsWith('navigate')) {
                return `🔗 ${toolResult.message || 'Navigation completed'}`;
              }

              // Format results for display
              let resultMessage = `🔧 Used ${toolCall.name}:\n\n`;
              
              if (toolCall.name === 'getProjects' && toolResult.projects) {
                resultMessage += `Found ${toolResult.projects.length} project(s):\n`;
                toolResult.projects.forEach(p => {
                  resultMessage += `• **${p.name}** (${p.status}) - ${p.task_count} tasks\n`;
                });
                
              } else if (toolCall.name === 'getTasks' && toolResult.tasks) {
                resultMessage += `Found ${toolResult.tasks.length} task(s):\n`;
                toolResult.tasks.forEach(t => {
                  resultMessage += `• **${t.title}** (${t.status}, ${t.priority}) - ${t.project_name}\n`;
                });
              } else if (toolCall.name === 'createQuickTask' && toolResult.success) {
                resultMessage += `Created task: **${toolResult.task.title}**\n`;
                resultMessage += `Priority: ${toolResult.task.priority}\n`;
                resultMessage += `Status: ${toolResult.task.status}`;
              } else if (toolCall.name === 'getSitemap') {
                resultMessage += `Available pages in TADA:\n`;
                Object.entries(toolResult.sitemap).forEach(([key, page]) => {
                  resultMessage += `• **${page.path}** - ${page.description}\n`;
                });
              } else if (toolCall.name === 'getAPIMap') {
                resultMessage += `Available API endpoints:\n`;
                Object.entries(toolResult.api_endpoints).forEach(([endpoint, methods]) => {
                  Object.entries(methods).forEach(([method, info]) => {
                    resultMessage += `• **${method} ${endpoint}** - ${info.description}\n`;
                  });
                });
              } else if (toolCall.name === 'queryAPI') {
                if (toolResult.success) {
                  resultMessage += `API Query successful (${toolResult.status}):\n`;
                  resultMessage += `**${toolResult.method} ${toolResult.endpoint}**\n\n`;
                  
                  // Format data based on endpoint
                  if (toolResult.endpoint.includes('/projects') && Array.isArray(toolResult.data)) {
                    resultMessage += `Found ${toolResult.data.length} projects:\n`;
                    toolResult.data.forEach(p => {
                      resultMessage += `• **${p.name || p.title}** (${p.status || 'active'})\n`;
                    });
                  } else if (toolResult.endpoint.includes('/tasks') && Array.isArray(toolResult.data)) {
                    resultMessage += `Found ${toolResult.data.length} tasks:\n`;
                    toolResult.data.forEach(t => {
                      resultMessage += `• **${t.title}** (${t.status}, ${t.priority || 'medium'})\n`;
                    });
                  } else {
                    // Generic response formatting
                    if (typeof toolResult.data === 'object' && Object.keys(toolResult.data).length < 10) {
                      Object.entries(toolResult.data).forEach(([key, value]) => {
                        resultMessage += `${key}: ${JSON.stringify(value)}\n`;
                      });
                    } else {
                      resultMessage += JSON.stringify(toolResult.data, null, 2);
                    }
                  }
                } else {
                  resultMessage += `API Query failed: ${toolResult.error}\n`;
                  resultMessage += `**${toolResult.method} ${toolResult.endpoint}**`;
                }
              } else {
                resultMessage += JSON.stringify(toolResult, null, 2);
              }
              
              // Add tool execution to conversation history
              messages.push({
                role: 'assistant',
                content: `I used ${toolCall.name} and got: ${JSON.stringify(toolResult)}`
              });
              
              // Check if this was the 'end' tool
              if (toolCall.name === 'end') {
                return `✅ ${toolResult.message}`;
              }
            } else {
              console.error(`Tool ${toolCall.name} not found in available tools`);
            }
          }
        }
        
        // Continue conversation after all tools are executed
        const followUpResult = await callCloudflareWorker("Please continue with the original request using the tools you now have available.", messages);
        return followUpResult;
      }

      // No tool calls, return regular response
      return result.response || 'Sorry, I didn\'t understand that.';
      
    } catch (error) {
      console.error('AI request error:', error);
      throw error;
    }
  }

  const executeToolCall = async (toolName, parameters) => {
    const tool = availableTools.find(t => t.name === toolName)
    if (!tool) {
      throw new Error(`Tool ${toolName} not found`)
    }

    try {
      const result = await tool.implementation(parameters)
      return result
    } catch (error) {
      console.error(`Tool execution error for ${toolName}:`, error)
      throw error
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setLoading(true)

    // Add user message to chat
    const newMessages = [...messages, { role: 'user', content: userMessage }]
    setMessages(newMessages)

    try {
      // Get AI response
      const aiResponse = await callCloudflareWorker(userMessage, messages)
      let responseContent = aiResponse

      // Add AI response to chat
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: responseContent,
        timestamp: new Date().toISOString()
      }])

    } catch (error) {
      console.error('Chat error:', error)
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Sorry, I encountered an error: ${error.message}`,
        error: true
      }])
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed top-16 right-4 w-96 h-96 z-50 bg-background border rounded-lg shadow-lg flex flex-col">
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-primary" />
          <span className="font-medium">AI Assistant</span>
          <Badge variant="secondary" className="text-xs">
            {input.includes('gpt') ? 'GPT-OSS 120B' : 'MISTRAL SMALL 3.1'}
          </Badge>
          {input.includes('gpt') && (
            <Badge variant="outline" className="text-xs text-amber-600">
              *Note: GPT can't use tools. Switch to Mistral to execute tools.
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          ✕
        </Button>
      </div>

      <div className="flex-1 p-3 overflow-y-auto space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-8">
            <Brain className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Ask me anything about your projects!</p>
            <div className="text-xs mt-2 space-y-1">
              <p>"Take me to my most recent project"</p>
              <p>"Show me my pending tasks"</p>
              <p>"Create a task to review the dashboard"</p>
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] p-2 rounded-lg text-sm ${
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : message.error
                  ? 'bg-destructive/10 text-destructive'
                  : message.tool
                  ? 'bg-muted text-muted-foreground border'
                  : 'bg-muted'
              }`}
            >
              {message.tool && (
                <div className="flex items-center gap-1 text-xs mb-1">
                  <ExternalLink className="h-3 w-3" />
                  <span className="font-mono">{message.tool}</span>
                </div>
              )}
              <div className="whitespace-pre-wrap">{message.content}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted p-2 rounded-lg text-sm flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything..."
            className="flex-1"
            disabled={loading}
          />
          <Button type="submit" size="sm" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  )
}