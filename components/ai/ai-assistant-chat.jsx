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

  // Available tools for the AI assistant (MOCK IMPLEMENTATIONS FOR TESTING)
  const availableTools = [
    {
      name: 'getProjects',
      description: 'Get list of user projects with filtering and sorting. Returns array of projects with id, name, description, created_at, status',
      parameters: {
        limit: { type: 'number', description: 'Max number of projects to return' },
        orderBy: { type: 'string', description: 'Field to order by (created_at, updated_at, name)' },
        direction: { type: 'string', description: 'Sort direction (asc, desc)' },
        status: { type: 'string', description: 'Filter by status (active, completed, archived)' }
      },
      implementation: async (params = {}) => {
        try {
          // Build query string from parameters
          const queryParams = new URLSearchParams()
          if (params.status) queryParams.set('status', params.status)

          const response = await fetch(`/api/projects?${queryParams}`)
          if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`)
          }
          
          const data = await response.json()
          let projects = data.projects || []
          
          // API handles all filtering, sorting, and limiting
          return data
        } catch (error) {
          console.error('Projects API error:', error)
          // Fallback to mock data if API fails
          return { 
            projects: [
              {
                id: 'proj_001',
                name: 'TADA Project Management System',
                description: 'Main project management application',
                status: 'active',
                created_at: '2025-01-20T10:00:00Z',
                task_count: 24
              }
            ], 
            total: 1,
            error: `API unavailable: ${error.message}`
          }
        }
      }
    },
    {
      name: 'navigateToProject', 
      description: 'Navigate to a specific project page. Use the exact UUID from getProjects (not slug or name)',
      parameters: {
        projectId: { type: 'string', description: 'Project UUID (not slug) - get this from getProjects response', required: true }
      },
      implementation: async ({ projectId }) => {
        router.push(`/projects/${projectId}`)
        return { success: true, message: `Navigating to project ${projectId}` }
      }
    },
    {
      name: 'getTasks',
      description: 'Get list of tasks with filtering. Returns array of tasks with id, title, status, priority, project info',
      parameters: {
        projectId: { type: 'string', description: 'Filter tasks by project ID' },
        status: { type: 'string', description: 'Filter by task status (pending, in_progress, completed)' },
        limit: { type: 'number', description: 'Max number of tasks to return' }
      },
      implementation: async (params = {}) => {
        try {
          // Build query string from parameters
          const queryParams = new URLSearchParams()
          if (params.projectId) queryParams.set('projectId', params.projectId)
          if (params.status) queryParams.set('status', params.status)
          
          const response = await fetch(`/api/tasks?${queryParams}`)
          if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`)
          }
          
          const data = await response.json()
          let tasks = data.tasks || []
          
          // Apply limit after API call
          if (params.limit) {
            tasks = tasks.slice(0, params.limit)
          }
          
          return { tasks, total: tasks.length }
        } catch (error) {
          console.error('Tasks API error:', error)
          return { 
            tasks: [], 
            total: 0,
            error: `API unavailable: ${error.message}`
          }
        }
      }
    },
    {
      name: 'navigateToTasks',
      description: 'Navigate to the tasks page or specific task filters',
      parameters: {
        status: { type: 'string', description: 'Filter tasks by status when navigating' }
      },
      implementation: async (params = {}) => {
        const url = params.status ? `/tasks?status=${params.status}` : '/tasks'
        router.push(url)
        return { success: true, message: `Navigating to tasks page${params.status ? ` filtered by ${params.status}` : ''}` }
      }
    },
    {
      name: 'navigateToCalendar',
      description: 'Navigate to the calendar view',
      parameters: {},
      implementation: async () => {
        router.push('/dashboard/calendar')
        return { success: true, message: 'Navigating to calendar view' }
      }
    },
    {
      name: 'navigateToTemplates',
      description: 'Navigate to project templates page',
      parameters: {},
      implementation: async () => {
        router.push('/templates')
        return { success: true, message: 'Navigating to project templates' }
      }
    },
    {
      name: 'searchContent',
      description: 'Search across all content (projects, tasks, files, messages). Returns combined search results',
      parameters: {
        q: { type: 'string', description: 'Search query text', required: true },
        type: { type: 'string', description: 'Content type filter (projects, tasks, files, messages, all)' },
        limit: { type: 'number', description: 'Max results to return (default 10)' }
      },
      implementation: async (params) => {
        try {
          const queryParams = new URLSearchParams()
          queryParams.set('q', params.q)
          if (params.type) queryParams.set('type', params.type)
          if (params.limit) queryParams.set('limit', params.limit.toString())
          
          const response = await fetch(`/api/search?${queryParams}`)
          if (!response.ok) throw new Error(`Search failed: ${response.status}`)
          
          const data = await response.json()
          return data
        } catch (error) {
          return { results: [], total: 0, error: error.message }
        }
      }
    },
    {
      name: 'getNotifications',
      description: 'Get user notifications. Returns list of notifications with read/unread status',
      parameters: {
        limit: { type: 'number', description: 'Max notifications to return' },
        unreadOnly: { type: 'boolean', description: 'Only return unread notifications' }
      },
      implementation: async (params) => {
        try {
          const queryParams = new URLSearchParams()
          if (params.limit) queryParams.set('limit', params.limit.toString())
          if (params.unreadOnly) queryParams.set('unreadOnly', 'true')
          
          const response = await fetch(`/api/notifications?${queryParams}`)
          if (!response.ok) throw new Error(`Notifications failed: ${response.status}`)
          
          const data = await response.json()
          return data
        } catch (error) {
          return { notifications: [], total: 0, error: error.message }
        }
      }
    },
    {
      name: 'getTeams',
      description: 'Get user teams. Returns list of teams user belongs to',
      parameters: {
        includeStats: { type: 'boolean', description: 'Include team member/project counts' }
      },
      implementation: async (params) => {
        try {
          const queryParams = new URLSearchParams()
          if (params.includeStats) queryParams.set('includeStats', 'true')
          
          const response = await fetch(`/api/teams?${queryParams}`)
          if (!response.ok) throw new Error(`Teams failed: ${response.status}`)
          
          const data = await response.json()
          return data
        } catch (error) {
          return { teams: [], total: 0, error: error.message }
        }
      }
    },
    {
      name: 'getTimeEntries',
      description: 'Get time tracking entries. Returns time logs with duration and project info',
      parameters: {
        projectId: { type: 'string', description: 'Filter by project ID' },
        startDate: { type: 'string', description: 'Start date filter (YYYY-MM-DD)' },
        endDate: { type: 'string', description: 'End date filter (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max entries to return' }
      },
      implementation: async (params) => {
        try {
          const queryParams = new URLSearchParams()
          if (params.projectId) queryParams.set('projectId', params.projectId)
          if (params.startDate) queryParams.set('startDate', params.startDate)
          if (params.endDate) queryParams.set('endDate', params.endDate)
          if (params.limit) queryParams.set('limit', params.limit.toString())
          
          const response = await fetch(`/api/time?${queryParams}`)
          if (!response.ok) throw new Error(`Time entries failed: ${response.status}`)
          
          const data = await response.json()
          return data
        } catch (error) {
          return { timeEntries: [], totalHours: 0, error: error.message }
        }
      }
    },
    {
      name: 'getFiles',
      description: 'Get uploaded files. Returns list of files with metadata',
      parameters: {
        projectId: { type: 'string', description: 'Filter by project ID' },
        type: { type: 'string', description: 'File type filter (image, document, etc)' },
        limit: { type: 'number', description: 'Max files to return' }
      },
      implementation: async (params) => {
        try {
          const queryParams = new URLSearchParams()
          if (params.projectId) queryParams.set('projectId', params.projectId)
          if (params.type) queryParams.set('type', params.type)
          if (params.limit) queryParams.set('limit', params.limit.toString())
          
          const response = await fetch(`/api/files?${queryParams}`)
          if (!response.ok) throw new Error(`Files failed: ${response.status}`)
          
          const data = await response.json()
          return data
        } catch (error) {
          return { files: [], total: 0, error: error.message }
        }
      }
    },
    {
      name: 'createTask',
      description: 'Create a new task with full details',
      parameters: {
        title: { type: 'string', description: 'Task title', required: true },
        description: { type: 'string', description: 'Task description' },
        priority: { type: 'string', description: 'Priority: low, medium, high, urgent' },
        status: { type: 'string', description: 'Status: pending, in_progress, completed' },
        projectId: { type: 'string', description: 'Project ID to assign task to' },
        dueDate: { type: 'string', description: 'Due date (YYYY-MM-DD)' },
        assignedTo: { type: 'string', description: 'User ID to assign task to' }
      },
      implementation: async (params) => {
        try {
          const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params)
          })
          if (!response.ok) throw new Error(`Create failed: ${response.status}`)
          const data = await response.json()
          return { success: true, task: data.task, message: `Created task: ${params.title}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'createProject',
      description: 'Create a new project with full details',
      parameters: {
        name: { type: 'string', description: 'Project name', required: true },
        description: { type: 'string', description: 'Project description' },
        status: { type: 'string', description: 'Status: active, completed, archived' },
        teamId: { type: 'string', description: 'Team ID to assign project to' },
        dueDate: { type: 'string', description: 'Due date (YYYY-MM-DD)' },
        priority: { type: 'string', description: 'Priority: low, medium, high, urgent' }
      },
      implementation: async (params) => {
        try {
          const response = await fetch('/api/projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params)
          })
          if (!response.ok) throw new Error(`Create failed: ${response.status}`)
          const data = await response.json()
          return { success: true, project: data.project, message: `Created project: ${params.name}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'updateTask',
      description: 'Update an existing task',
      parameters: {
        taskId: { type: 'string', description: 'Task ID to update', required: true },
        title: { type: 'string', description: 'New task title' },
        description: { type: 'string', description: 'New task description' },
        status: { type: 'string', description: 'New status: pending, in_progress, completed' },
        priority: { type: 'string', description: 'New priority: low, medium, high, urgent' },
        dueDate: { type: 'string', description: 'New due date (YYYY-MM-DD)' },
        assignedTo: { type: 'string', description: 'New assignee user ID' }
      },
      implementation: async (params) => {
        try {
          const { taskId, ...updateData } = params
          const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
          })
          if (!response.ok) throw new Error(`Update failed: ${response.status}`)
          const data = await response.json()
          return { success: true, task: data.task, message: `Updated task: ${taskId}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'updateProject',
      description: 'Update an existing project',
      parameters: {
        projectId: { type: 'string', description: 'Project ID to update', required: true },
        name: { type: 'string', description: 'New project name' },
        description: { type: 'string', description: 'New project description' },
        status: { type: 'string', description: 'New status: active, completed, archived' },
        priority: { type: 'string', description: 'New priority: low, medium, high, urgent' },
        dueDate: { type: 'string', description: 'New due date (YYYY-MM-DD)' }
      },
      implementation: async (params) => {
        try {
          const { projectId, ...updateData } = params
          const response = await fetch(`/api/projects/${projectId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
          })
          if (!response.ok) throw new Error(`Update failed: ${response.status}`)
          const data = await response.json()
          return { success: true, project: data.project, message: `Updated project: ${params.name || projectId}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'deleteTask',
      description: 'Delete a task by ID',
      parameters: {
        taskId: { type: 'string', description: 'Task ID to delete', required: true }
      },
      implementation: async (params) => {
        try {
          const response = await fetch(`/api/tasks/${params.taskId}`, {
            method: 'DELETE'
          })
          if (!response.ok) throw new Error(`Delete failed: ${response.status}`)
          return { success: true, message: `Deleted task: ${params.taskId}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'deleteProject',
      description: 'Delete a project by ID',
      parameters: {
        projectId: { type: 'string', description: 'Project ID to delete', required: true }
      },
      implementation: async (params) => {
        try {
          const response = await fetch(`/api/projects/${params.projectId}`, {
            method: 'DELETE'
          })
          if (!response.ok) throw new Error(`Delete failed: ${response.status}`)
          return { success: true, message: `Deleted project: ${params.projectId}` }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'startTimer',
      description: 'Start time tracking for a task or project',
      parameters: {
        taskId: { type: 'string', description: 'Task ID to track time for' },
        projectId: { type: 'string', description: 'Project ID to track time for' },
        description: { type: 'string', description: 'Description of work being done' }
      },
      implementation: async (params) => {
        try {
          const response = await fetch('/api/time/timer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'start', ...params })
          })
          if (!response.ok) throw new Error(`Timer start failed: ${response.status}`)
          const data = await response.json()
          return { success: true, timer: data.timer, message: 'Timer started' }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'stopTimer',
      description: 'Stop the currently running time tracker',
      parameters: {},
      implementation: async () => {
        try {
          const response = await fetch('/api/time/timer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'stop' })
          })
          if (!response.ok) throw new Error(`Timer stop failed: ${response.status}`)
          const data = await response.json()
          return { success: true, timer: data.timer, message: 'Timer stopped' }
        } catch (error) {
          return { success: false, error: error.message }
        }
      }
    },
    {
      name: 'uploadFile',
      description: 'Upload a file to a project',
      parameters: {
        projectId: { type: 'string', description: 'Project ID to upload file to' },
        fileName: { type: 'string', description: 'Name of the file', required: true },
        fileType: { type: 'string', description: 'MIME type of the file' },
        description: { type: 'string', description: 'File description' }
      },
      implementation: async (params) => {
        // Note: This would typically handle file upload via FormData
        // For now, just simulate the API call structure
        return { success: false, message: 'File upload requires FormData - use file input instead' }
      }
    },
    {
      name: 'end',
      description: 'Call this when you have completed the user request and the workflow is finished',
      parameters: {
        message: { type: 'string', description: 'Final message to the user', required: true }
      },
      implementation: async ({ message }) => {
        return { success: true, finished: true, message }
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
        // MOCK SEARCH RESULTS
        const mockResults = {
          projects: [
            { id: 'proj_001', name: 'TADA Project Management System', description: 'Main project', match_type: 'name' }
          ],
          tasks: [
            { id: 'task_001', title: 'Implement AI assistant', description: 'Build chat interface', match_type: 'title' },
            { id: 'task_003', title: 'Test AI functionality', description: 'End-to-end testing', match_type: 'description' }
          ],
          total: 3
        }
        return mockResults
      }
    },
    {
      name: 'getSitemap',
      description: 'Get the sitemap of available pages and routes in TADA',
      parameters: {},
      implementation: async () => {
        return {
          sitemap: {
            dashboard: {
              path: '/dashboard',
              description: 'Main dashboard with overview and stats',
              sections: ['Recent tasks', 'Project overview', 'Activity feed', 'Time tracking']
            },
            projects: {
              path: '/projects',
              description: 'All projects list and management',
              actions: ['Create new project', 'View project details', 'Edit projects']
            },
            tasks: {
              path: '/tasks',
              description: 'Task management and tracking',
              filters: ['Status (pending/in_progress/completed)', 'Priority', 'Project']
            },
            calendar: {
              path: '/dashboard/calendar',
              description: 'Calendar view with due dates and scheduling',
              features: ['Due date tracking', 'Milestone view', 'Schedule planning']
            },
            templates: {
              path: '/templates',
              description: 'Project templates for quick-start',
              available: ['Web App', 'Mobile App', 'Marketing Campaign', 'Team Onboarding']
            },
            teams: {
              path: '/teams',
              description: 'Team collaboration and management',
              features: ['Team creation', 'Member management', 'Collaboration tools']
            },
            time: {
              path: '/time',
              description: 'Time tracking and productivity monitoring',
              features: ['Timer widgets', 'Billing rates', 'Time reports']
            },
            ai_estimation: {
              path: '/ai/estimation',
              description: 'AI-powered project estimation and SWOT analysis',
              features: ['Task breakdown', 'Time estimation', 'Risk analysis']
            },
            clipboard: {
              path: '/clipboard',
              description: 'Cloud clipboard and snippet management',
              features: ['Cross-device sync', 'Text snippets', 'Code sharing']
            },
            webhooks: {
              path: '/webhooks',
              description: 'Automation and integration management',
              features: ['Workflow triggers', 'API integrations', 'Event handling']
            },
            settings: {
              path: '/dashboard/settings',
              description: 'Application preferences and configuration',
              sections: ['Profile', 'Notifications', 'Integrations', 'Security']
            },
            admin: {
              path: '/admin',
              description: 'Admin panel for user management (admin only)',
              access: 'Admin role required'
            }
          }
        }
      }
    },
    {
      name: 'navigateToPage',
      description: 'Navigate to any page in the TADA application using router push',
      parameters: {
        path: { type: 'string', description: 'The path to navigate to (e.g. /projects, /tasks, /dashboard)', required: true },
        description: { type: 'string', description: 'Optional description of where you are taking the user' }
      },
      implementation: async ({ path, description }) => {
        router.push(path)
        return { 
          success: true, 
          message: `Navigating to ${path}${description ? ` - ${description}` : ''}`,
          action: 'navigate',
          path: path
        }
      }
    },
    {
      name: 'queryAPI',
      description: 'Query any TADA API endpoint with parameters',
      parameters: {
        endpoint: { type: 'string', description: 'API endpoint path (e.g. /api/projects, /api/tasks)', required: true },
        method: { type: 'string', description: 'HTTP method (GET, POST, PUT, DELETE)', required: true },
        params: { type: 'object', description: 'Query parameters or request body' },
        description: { type: 'string', description: 'What this query is for' }
      },
      implementation: async ({ endpoint, method = 'GET', params = {}, description }) => {
        try {
          let url = endpoint
          let fetchOptions = {
            method: method.toUpperCase(),
            headers: { 'Content-Type': 'application/json' }
          }

          if (method.toUpperCase() === 'GET' && Object.keys(params).length > 0) {
            const searchParams = new URLSearchParams()
            Object.entries(params).forEach(([key, value]) => {
              if (value !== undefined) searchParams.set(key, value.toString())
            })
            url += `?${searchParams}`
          } else if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase())) {
            fetchOptions.body = JSON.stringify(params)
          }

          console.log(`API Query: ${method.toUpperCase()} ${url}`, params)
          const response = await fetch(url, fetchOptions)
          const data = await response.json()
          
          return {
            success: response.ok,
            status: response.status,
            data: data,
            endpoint: endpoint,
            method: method.toUpperCase(),
            description: description || `Queried ${endpoint}`
          }
        } catch (error) {
          return {
            success: false,
            error: error.message,
            endpoint: endpoint,
            method: method.toUpperCase()
          }
        }
      }
    },
    {
      name: 'getAPIMap',
      description: 'Get map of available API endpoints and their parameters',
      parameters: {},
      implementation: async () => {
        return {
          api_endpoints: {
            '/api/projects': {
              GET: { description: 'List projects', params: ['limit', 'orderBy', 'direction', 'status'] },
              POST: { description: 'Create project', body: ['name', 'description', 'status'] }
            },
            '/api/projects/[id]': {
              GET: { description: 'Get project details', params: [] },
              PUT: { description: 'Update project', body: ['name', 'description', 'status'] },
              DELETE: { description: 'Delete project', params: [] }
            },
            '/api/projects/from-template': {
              POST: { description: 'Create project from template', body: ['templateId', 'customizations'] }
            },
            '/api/tasks': {
              GET: { description: 'List tasks', params: ['limit', 'status', 'priority', 'projectId'] },
              POST: { description: 'Create task', body: ['title', 'description', 'priority', 'projectId'] }
            },
            '/api/tasks/[id]': {
              GET: { description: 'Get task details', params: [] },
              PUT: { description: 'Update task', body: ['title', 'description', 'status', 'priority'] },
              DELETE: { description: 'Delete task', params: [] }
            },
            '/api/search': {
              GET: { description: 'Search content', params: ['q', 'type'] }
            },
            '/api/time/timer': {
              GET: { description: 'Get active timer', params: [] },
              POST: { description: 'Start/stop timer', body: ['action', 'taskId'] }
            },
            '/api/activities': {
              GET: { description: 'Get activity feed', params: ['limit', 'type'] }
            },
            '/api/clipboard': {
              GET: { description: 'List clipboard items', params: ['limit'] },
              POST: { description: 'Save clipboard item', body: ['content', 'type'] }
            },
            '/api/webhooks': {
              GET: { description: 'List webhooks', params: [] },
              POST: { description: 'Create webhook', body: ['url', 'events'] }
            }
          },
          examples: [
            'queryAPI with endpoint="/api/projects" method="GET" params={"limit": 5, "status": "active"}',
            'queryAPI with endpoint="/api/tasks" method="POST" params={"title": "New task", "priority": "high"}',
            'queryAPI with endpoint="/api/search" method="GET" params={"q": "AI assistant", "type": "tasks"}'
          ]
        }
      }
    }
  ]

  const callCloudflareWorker = async (userMessage, previousMessages = []) => {
    // Build conversation with system prompt for tools
    const systemPrompt = `You are a helpful AI assistant for TADA project management. You have access to these tools:

${availableTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

Use the tools when users ask for things you can help with. Always be helpful and concise.`;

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
      console.log('Calling worker with:', { messages, tools: availableTools.length });

      const response = await fetch('https://simple-ai-assistant.travis-522.workers.dev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'bearer tada-ai-2024'
        },
        body: JSON.stringify({
          messages,
          tools: availableTools,
          model: userMessage.includes('gpt') ? '@cf/openai/gpt-oss-120b' : '@cf/mistralai/mistral-small-3.1-24b-instruct'
        })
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
            const tool = availableTools.find(t => t.name === toolCall.name);
            if (tool) {
              console.log(`Executing tool: ${toolCall.name}`, toolCall.arguments);
              
              const toolResult = await tool.implementation(toolCall.arguments);
              console.log('Tool result:', toolResult);
              
              // Handle navigation tools
              if (['navigateToProject', 'navigateToTasks', 'navigateToCalendar', 'navigateToTemplates'].includes(toolCall.name)) {
                return `🔗 ${toolResult.message}`;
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
              
              // Check if this was the 'end' tool
              if (toolCall.name === 'end') {
                return `✅ ${toolResult.message}`;
              }
              
              // Continue the conversation by sending tool result back to AI
              const updatedMessages = [
                ...messages,
                { role: 'assistant', content: `I used ${toolCall.name} and got: ${JSON.stringify(toolResult)}` }
              ];
              
              // Recursively call AI with the updated context
              return await callCloudflareWorker(userMessage, updatedMessages);
            } else {
              return resultMessage;
            }
          }
        }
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