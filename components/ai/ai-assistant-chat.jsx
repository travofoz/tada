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

  // Load minimal discovery tools only
  const loadTools = async () => {
    try {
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
            
            // Replace tools for this category only - keep baseline + current category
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
              
              // Keep only baseline discovery tools + new category tools
              const baselineTools = toolsRef.current.filter(t => 
                ['get_available_tool_categories', 'get_tools_for_category', 'navigate_to_route', 'end'].includes(t.name)
              )
              const updatedTools = [...baselineTools, ...newTools]
              
              toolsRef.current = updatedTools
              setAvailableTools(updatedTools)
            }
            
            return { tools_updated: true, category, count: result.tools?.length || 0 }
          }
        },
        {
          name: 'navigate_to_route',
          description: 'Navigate to application route',
          parameters: {
            path: { type: 'string', required: true, description: 'Route path' }
          },
          implementation: async ({ path }) => {
            router.push(path)
            return { success: true, navigated_to: path }
          }
        },
        {
          name: 'end',
          description: 'Complete task with final message',
          parameters: {
            message: { type: 'string', required: true, description: 'Final message' }
          },
          implementation: async ({ message }) => {
            return { message, completed: true }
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
    const systemPrompt = `You MUST use tools to get real data. NEVER make up or simulate data.

TOOL MANAGEMENT:
- You have baseline discovery tools always available
- Call get_tools_for_category to load tools for a specific area (projects, tasks, etc.)
- This REPLACES previous category tools with new ones - keeps context focused
- If you need different tools, call get_tools_for_category again with different category

WORKFLOW:
1. Call get_available_tool_categories if needed
2. Call get_tools_for_category for relevant category (projects, tasks, etc.)
3. Use the loaded tools to get ACTUAL data from APIs  
4. Only navigate if user asks to "go to" somewhere
5. Call end with final answer using REAL data

FORBIDDEN: Never make up data, simulate results, or show "[TOOL_CALLS]" text.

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
            temperature: 0.1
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
              let resultMessage;
              
              // Discovery tools: show status, not data (real value is side effect)
              if (toolCall.name === 'get_available_tool_categories' || toolCall.name === 'get_tools_for_category') {
                resultMessage = `${toolCall.name === 'get_tools_for_category' ? 'Category tools' : 'Tool categories'} loaded.`;
              } else {
                resultMessage = `🔧 Used ${toolCall.name}:\n\n`;
              }
              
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
              if (toolCall.name === 'get_available_tool_categories' || toolCall.name === 'get_tools_for_category') {
                messages.push({
                  role: 'assistant',
                  content: `${toolCall.name} completed. Tools are now available for use.`
                });
              } else {
                messages.push({
                  role: 'assistant',
                  content: `I used ${toolCall.name} and got: ${JSON.stringify(toolResult)}`
                });
              }
              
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
    <div className="fixed left-2 right-2 top-16 bottom-2 z-50 flex w-auto flex-col overflow-hidden rounded-lg border bg-background shadow-lg sm:bottom-auto sm:left-auto sm:right-4 sm:h-96 sm:w-96">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b p-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Brain className="h-4 w-4 shrink-0 text-primary" />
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
        <Button variant="ghost" size="sm" className="shrink-0" onClick={onClose} aria-label="Close AI assistant">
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

      <form onSubmit={handleSubmit} className="shrink-0 border-t p-3">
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