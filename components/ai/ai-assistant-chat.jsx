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
  const [tools, setTools] = useState([])
  const router = useRouter()
  const { data: session } = useSession()
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Available tools for the AI assistant
  const availableTools = [
    {
      name: 'getProjects',
      description: 'Get list of user projects with filtering and sorting',
      parameters: {
        limit: { type: 'number', description: 'Max number of projects to return' },
        orderBy: { type: 'string', description: 'Field to order by (created_at, updated_at, name)' },
        direction: { type: 'string', description: 'Sort direction (asc, desc)' },
        status: { type: 'string', description: 'Filter by status (active, completed, archived)' }
      },
      implementation: async (params = {}) => {
        const searchParams = new URLSearchParams()
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) searchParams.set(key, value.toString())
        })
        
        const response = await fetch(`/api/projects?${searchParams}`)
        const data = await response.json()
        return data
      }
    },
    {
      name: 'navigateToProject', 
      description: 'Navigate to a specific project page',
      parameters: {
        projectId: { type: 'string', description: 'Project ID to navigate to', required: true }
      },
      implementation: async ({ projectId }) => {
        router.push(`/projects/${projectId}`)
        return { success: true, message: `Navigated to project ${projectId}` }
      }
    },
    {
      name: 'getTasks',
      description: 'Get list of tasks with filtering',
      parameters: {
        projectId: { type: 'string', description: 'Filter tasks by project ID' },
        status: { type: 'string', description: 'Filter by task status' },
        limit: { type: 'number', description: 'Max number of tasks to return' }
      },
      implementation: async (params = {}) => {
        const searchParams = new URLSearchParams()
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) searchParams.set(key, value.toString())
        })
        
        const response = await fetch(`/api/tasks?${searchParams}`)
        const data = await response.json()
        return data
      }
    },
    {
      name: 'createQuickTask',
      description: 'Create a new task quickly',
      parameters: {
        title: { type: 'string', description: 'Task title', required: true },
        description: { type: 'string', description: 'Task description' },
        priority: { type: 'string', description: 'Task priority (low, medium, high, urgent)' },
        projectId: { type: 'string', description: 'Project ID to add task to' }
      },
      implementation: async (params) => {
        const response = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...params,
            status: 'pending',
            userId: session?.user?.id
          })
        })
        const data = await response.json()
        return data
      }
    },
    {
      name: 'searchContent',
      description: 'Search across projects, tasks, and other content',
      parameters: {
        query: { type: 'string', description: 'Search query', required: true },
        type: { type: 'string', description: 'Content type to search (projects, tasks, all)' }
      },
      implementation: async ({ query, type = 'all' }) => {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&type=${type}`)
        const data = await response.json()
        return data
      }
    }
  ]

  const callCloudflareWorker = async (userMessage, previousMessages = []) => {
    const systemPrompt = `You are a helpful AI assistant for the TADA project management platform. You have access to the following tools to help users:

- getProjects: Get list of user projects with filtering and sorting
- navigateToProject: Navigate to a specific project page  
- getTasks: Get list of tasks with filtering
- createQuickTask: Create a new task quickly
- searchContent: Search across projects, tasks, and other content

When a user asks you to do something:
1. If you need to call a tool, respond with a JSON object on its own line: {"tool": "toolName", "parameters": {...}}
2. If you're providing information or conversation, respond normally
3. Be concise and helpful
4. Always explain what you're doing when using tools

Examples:
- "Take me to my most recent project" -> {"tool": "getProjects", "parameters": {"limit": 1, "orderBy": "created_at", "direction": "desc"}} then {"tool": "navigateToProject", "parameters": {"projectId": "..."}}
- "Show me my pending tasks" -> {"tool": "getTasks", "parameters": {"status": "pending"}}
- "Create a task to review the dashboard" -> {"tool": "createQuickTask", "parameters": {"title": "Review the dashboard", "priority": "medium"}}

Current user: ${session?.user?.email || 'Anonymous'}`

    const messages = [
      { role: 'system', content: systemPrompt },
      ...previousMessages,
      { role: 'user', content: userMessage }
    ]

    try {
      // Get current domain for API calls
      const baseUrl = window.location.origin
      const sessionToken = session?.accessToken || 'placeholder'

      const response = await fetch('https://ai-assistant-tools.travis-522.workers.dev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'bearer tada-ai-2024'
        },
        body: JSON.stringify({
          messages,
          tools: availableTools,
          baseUrl,
          sessionToken
        })
      })

      const result = await response.json()
      
      if (!result.success) {
        throw new Error(result.error || 'AI request failed')
      }

      // Handle navigation actions
      if (result.toolCalls) {
        result.toolCalls.forEach(toolCall => {
          if (toolCall.result?.action === 'navigate') {
            router.push(toolCall.result.url)
          }
        })
      }

      return result.response
    } catch (error) {
      console.error('AI request error:', error)
      throw error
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
      const aiResponse = await callCloudflareWorker(userMessage, availableTools, messages)
      let responseContent = aiResponse

      // The worker now handles tool calling, so we just use the response directly
      responseContent = aiResponse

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
          <Badge variant="secondary" className="text-xs">GPT-OSS 120B</Badge>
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