# AI Assistant System Documentation

## Overview
The AI assistant provides intelligent tool discovery and execution for TADA project management. Users can ask natural language questions and the AI discovers and uses appropriate API tools to answer them.

## Architecture

### Dynamic Tool Discovery
1. **Discovery Tools** - AI starts with 4 meta tools for discovering available tools
2. **Category Tools** - AI calls `get_tools_for_category` to get specific API tools 
3. **Dynamic Loading** - Discovered tools are added to available tools for immediate use
4. **API Execution** - AI can then call the actual API endpoints through the discovered tools

### Model Support
- **Mistral Small 3.1** - Supports function calling and tool usage
- **GPT OSS 120B** - Text-only mode (tools disabled, different API format)

### Tool Flow Example
```
User: "How many tasks do I have?"
↓
AI: calls get_available_tool_categories()
↓  
System: returns 32 categories including "tasks"
↓
AI: calls get_tools_for_category({ category: "tasks" })
↓
System: returns 12 task tools including getTasks, adds them to available tools
↓
AI: calls getTasks()  
↓
System: executes GET /api/tasks, returns task list
↓
AI: counts tasks and responds "You have 15 tasks"
```

## Key Components

### `/components/ai/ai-assistant-chat.jsx`
- Main chat interface component
- Handles model switching (GPT/Mistral)  
- Implements dynamic tool discovery
- Manages conversation flow and tool execution

### Discovery Tools
- `get_available_tool_categories` - Lists all tool categories
- `get_tools_for_category` - Gets tools for specific category, adds them to available tools
- `get_ui_tools_for_route` - Gets UI tools for current route
- `wait_timer` - Meta tool for timing delays
- `end` - Signals task completion

### Cloudflare Worker
- Endpoint: `https://simple-ai-assistant.travis-522.workers.dev`
- Handles model-specific API formatting
- Converts tools to proper schema for each model
- Returns structured responses with tool calls

## Usage

### Basic Questions
```javascript
"What projects do I have?" 
// → Discovers project tools → calls getProjects → lists projects

"Create a task called 'Review code'"
// → Discovers task tools → calls createTask → creates new task
```

### Model Selection
- Default: Mistral (supports tools)
- Include "gpt" in message to use GPT (text-only)
- Component shows warning when GPT selected about no tool support

### Tool Discovery Process
1. AI starts with discovery tools only
2. User asks question requiring data access
3. AI calls `get_available_tool_categories` to see available categories  
4. AI calls `get_tools_for_category` for relevant category (e.g., "tasks")
5. System dynamically adds discovered API tools to available tools
6. AI can now call actual API tools (getTasks, createTask, etc.)
7. AI calls `end` with final answer

## Authentication
- Uses NextAuth session tokens
- All API calls authenticated via session
- See `howto-auth.md` for authentication flow

## Error Handling
- Tool execution errors passed back to AI
- AI can retry with different approaches
- Fallback to text-only responses if tools fail

## Future Enhancements
- ARIA-based UI tool discovery
- Route-specific tool contexts
- Multi-step workflow execution
- Tool result caching