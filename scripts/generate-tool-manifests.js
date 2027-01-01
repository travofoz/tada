#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');
const {
  jsDocTypeToJsonSchema,
  normalizeSchemaValue,
  assertValidToolSchemas
} = require('../lib/tool-schema');

// AI Worker configuration
const AI_WORKER_URL = 'https://simple-ai.travis-522.workers.dev';
const AI_WORKER_AUTH = 'bearer tada-ai-2024';

/**
 * Build-time Tool Manifest Generator
 * 
 * Scans codebase and generates organized tool manifests for AI assistant:
 * - API tools from @tool annotations
 * - UI semantic tools from ARIA/data-tool attributes  
 * - Router tools from Next.js file structure
 * - Storage, auth, theme, and notification tools
 * 
 * Runs during build and HMR for always-current tooling
 */

const MANIFEST_DIR = path.join(process.cwd(), 'public', 'manifests');
const PAGES_DIR = path.join(process.cwd(), 'pages');
const COMPONENTS_DIR = path.join(process.cwd(), 'components');
const APP_DIR = path.join(process.cwd(), 'app');

// Ensure manifest directory exists
if (!fs.existsSync(MANIFEST_DIR)) {
  fs.mkdirSync(MANIFEST_DIR, { recursive: true });
}

/**
 * Extract @tool annotations from API files
 */
async function generateAPIToolsManifest() {
  console.log('📡 Generating API tools manifest...');
  
  // Scan App Router APIs only (app/api/*/route.js)
  const apiFiles = await glob('app/api/**/route.js', { cwd: process.cwd() });
  const apiTools = {};
  
  console.log(`Found ${apiFiles.length} API files:`, apiFiles.slice(0, 5));
  
  for (const file of apiFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const tools = extractToolAnnotations(content, file);
      
      console.log(`${file}: Found ${tools.length} tools`);
      
      if (tools.length > 0) {
        const category = getCategoryFromPath(file);
        if (!apiTools[category]) {
          apiTools[category] = [];
        }
        apiTools[category].push(...tools);
        console.log(`Added to category "${category}":`, tools.map(t => t.name));
      }
    } catch (error) {
      console.warn(`Error reading ${file}:`, error.message);
    }
  }
  
  // Generate AI-powered category descriptions
  console.log('🤖 Generating AI-powered category descriptions...');
  const enrichedCategories = await enrichCategoriesWithAI(apiTools);
  
  const manifest = {
    generated: new Date().toISOString(),
    total_tools: Object.values(apiTools).flat().length,
    categories: Object.keys(apiTools),
    category_descriptions: enrichedCategories,
    tools: apiTools
  };
  
  assertValidToolSchemas(Object.values(apiTools).flat(), 'api-tools');

  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'api-tools.json'),
    JSON.stringify(manifest, null, 2)
  );
  
  console.log(`✅ Generated ${manifest.total_tools} API tools across ${manifest.categories.length} categories`);
  return manifest;
}

/**
 * Generate AI-powered category descriptions using Cloudflare Worker (single batch request)
 */
async function enrichCategoriesWithAI(apiTools) {
  try {
    console.log(`🤖 Generating descriptions for all ${Object.keys(apiTools).length} categories in single request...`);
    
    // Prepare all categories for batch processing
    const categorySummaries = Object.entries(apiTools).map(([category, tools]) => {
      const toolSummary = tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters?.map(p => `${p.name}: ${p.type}`)?.join(', ') || 'none'
      }));
      
      return {
        category,
        tool_count: tools.length,
        tools: toolSummary
      };
    });

    const prompt = `You are a technical writer creating API documentation for Mistral AI models to understand tool usage.

CONTEXT: Write tool category descriptions for an AI assistant (Mistral) that needs to know exactly when to call which API endpoints. Be direct and factual.

TASK: Write a single, precise sentence for each category describing the API functionality:
1. Start with the HTTP operation type (GET/POST/PUT/DELETE endpoints)
2. State the data entity being operated on
3. Include key parameters or filters where relevant
4. Use documentation terminology, not marketing language

TECHNICAL WRITING EXAMPLES:
- "CRUD endpoints for project entities with filtering by status, owner, and date parameters."
- "GET and POST endpoints for retrieving user notifications and creating new notification records."
- "Authentication endpoints for user registration, login validation, and session management."

CATEGORIES TO DESCRIBE:
${categorySummaries.map(cat => `
CATEGORY: "${cat.category}" (${cat.tool_count} tools)
TOOLS: ${cat.tools.map(t => `${t.name}: ${t.description}`).join(' | ')}
`).join('\n')}

RESPONSE FORMAT: Return a JSON object with category names as keys and descriptions as values. Example:
{
  "projects": "Project management tools for creating, updating, and organizing projects...",
  "tasks": "Task management tools that handle task creation, assignment...",
  "teams": "Team collaboration tools for managing team members..."
}

IMPORTANT: Return only valid JSON, no extra text or formatting.`;

    const response = await fetch(AI_WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': AI_WORKER_AUTH
      },
      body: JSON.stringify({
        model: '@cf/openai/gpt-oss-120b',
        input: prompt,
        reasoning: {
          effort: "medium",
          summary: "concise"
        }
      })
    });

    if (!response.ok) {
      console.warn(`AI batch request failed: ${response.status}`);
      return generateFallbackDescriptions(apiTools);
    }

    const result = await response.json();
    
    // Handle gpt-oss-120b response format
    let aiResponse = '{}';
    if (result.response && result.response.output) {
      // Find the assistant message in output array
      const assistantMsg = result.response.output.find(output => output.role === 'assistant');
      if (assistantMsg && assistantMsg.content && assistantMsg.content[0]) {
        aiResponse = assistantMsg.content[0].text || '{}';
      }
    } else if (result.response?.response) {
      aiResponse = result.response.response;
    } else if (result.response) {
      aiResponse = result.response;
    }
    
    try {
      // Try to parse JSON response
      const aiDescriptions = JSON.parse(aiResponse);
      const enrichedCategories = {};
      
      Object.entries(apiTools).forEach(([category, tools]) => {
        enrichedCategories[category] = {
          description: aiDescriptions[category] || `${category.charAt(0).toUpperCase() + category.slice(1)} tools for project management`,
          generated_by: aiDescriptions[category] ? 'gpt-oss-120b' : 'fallback',
          tool_count: tools.length,
          tools_summary: tools.map(t => t.name)
        };
      });
      
      console.log(`✅ Generated descriptions for ${Object.keys(aiDescriptions).length}/${Object.keys(apiTools).length} categories`);
      return enrichedCategories;
      
    } catch (parseError) {
      console.warn('Failed to parse AI JSON response:', parseError.message);
      console.log('Raw AI response:', aiResponse);
      return generateFallbackDescriptions(apiTools);
    }
    
  } catch (error) {
    console.warn('Error in batch AI generation:', error.message);
    return generateFallbackDescriptions(apiTools);
  }
}

/**
 * Generate fallback descriptions when AI fails
 */
function generateFallbackDescriptions(apiTools) {
  const enrichedCategories = {};
  Object.entries(apiTools).forEach(([category, tools]) => {
    enrichedCategories[category] = {
      description: `${category.charAt(0).toUpperCase() + category.slice(1)} tools for project management`,
      generated_by: 'fallback',
      tool_count: tools.length,
      tools_summary: tools.map(t => t.name)
    };
  });
  return enrichedCategories;
}

/**
 * Extract UI semantic tools from component files with route mapping
 */
async function generateUIToolsManifest() {
  console.log('🎨 Generating UI semantic tools manifest...');
  
  // First, build route-component mapping
  const routeComponentMap = await buildRouteComponentMap();
  
  const componentFiles = await glob('components/**/*.{js,jsx,ts,tsx}', { cwd: process.cwd() });
  const uiToolsByRoute = {};
  
  for (const file of componentFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const tools = extractUISemanticTools(content, file);
    
    if (tools.length > 0) {
      // Find which routes use this component
      const componentName = path.basename(file, path.extname(file));
      const routes = findRoutesUsingComponent(componentName, routeComponentMap);
      
      tools.forEach(tool => {
        tool.routes = routes;
        tool.component = componentName;
        
        // Group tools by route
        routes.forEach(route => {
          if (!uiToolsByRoute[route]) uiToolsByRoute[route] = [];
          uiToolsByRoute[route].push(tool);
        });
      });
    }
  }
  
  const manifest = {
    generated: new Date().toISOString(),
    total_tools: Object.values(uiToolsByRoute).flat().length,
    routes: Object.keys(uiToolsByRoute),
    tools_by_route: uiToolsByRoute,
    component_map: routeComponentMap
  };
  
  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'ui-tools.json'),
    JSON.stringify(manifest, null, 2)
  );
  
  console.log(`✅ Generated ${manifest.total_tools} UI semantic tools across ${manifest.routes.length} routes`);
  return manifest;
}

/**
 * Generate router tools from Next.js file structure
 */
async function generateRouterToolsManifest() {
  console.log('🧭 Generating router tools manifest...');
  
  // Scan pages directory
  const pageFiles = await glob('pages/**/*.{js,jsx,ts,tsx}', { cwd: process.cwd() });
  // Scan app directory if it exists
  const appFiles = fs.existsSync(APP_DIR) ? 
    await glob('app/**/page.{js,jsx,ts,tsx}', { cwd: process.cwd() }) : [];
  
  const routes = [];
  
  // Process pages router routes
  pageFiles.forEach(file => {
    if (file.includes('/api/')) return; // Skip API routes
    const route = pagesFileToRoute(file);
    if (route) routes.push(route);
  });
  
  // Process app router routes  
  appFiles.forEach(file => {
    const route = appFileToRoute(file);
    if (route) routes.push(route);
  });
  
  const manifest = {
    generated: new Date().toISOString(),
    total_routes: routes.length,
    router_type: appFiles.length > 0 ? 'app_router' : 'pages_router',
    routes: routes,
    navigation_tools: [
      {
        name: 'navigate_to_route',
        description: 'Navigate to any application route',
        parameters: ['path', 'query?', 'options?'],
        example: "navigate_to_route('/projects/123', { tab: 'tasks' })"
      },
      {
        name: 'go_back',
        description: 'Navigate back in browser history',
        parameters: [],
        example: 'go_back()'
      },
      {
        name: 'reload_page',
        description: 'Reload current page',
        parameters: ['hard?'],
        example: 'reload_page(true)'
      }
    ]
  };
  
  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'router-tools.json'),
    JSON.stringify(manifest, null, 2)
  );
  
  console.log(`✅ Generated ${routes.length} route tools`);
  return manifest;
}

/**
 * Generate meta tools manifest (timer, UI utilities, etc)
 */
async function generateMetaToolsManifest() {
  console.log('🔧 Generating meta tools manifest...');
  
  // Scan lib/ui-tools for @tool annotations
  const metaFiles = await glob('lib/ui-tools/**/*.js', { cwd: process.cwd() });
  const metaTools = {};
  
  for (const file of metaFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const tools = extractToolAnnotations(content, file);
      
      if (tools.length > 0) {
        const category = path.basename(file, '.js');
        if (!metaTools[category]) {
          metaTools[category] = [];
        }
        metaTools[category].push(...tools);
      }
    } catch (error) {
      console.warn(`Error reading ${file}:`, error.message);
    }
  }
  
  const manifest = {
    generated: new Date().toISOString(),
    total_tools: Object.values(metaTools).flat().length,
    categories: Object.keys(metaTools),
    tools: metaTools
  };
  
  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'meta-tools.json'),
    JSON.stringify(manifest, null, 2)
  );
  
  console.log(`✅ Generated ${manifest.total_tools} meta tools across ${manifest.categories.length} categories`);
  return manifest;
}

/**
 * Generate static tools manifest (storage, auth, theme, notifications)
 */
async function generateStaticToolsManifest() {
  console.log('⚙️ Generating static tools manifest...');
  
  const manifest = {
    generated: new Date().toISOString(),
    categories: {
      storage: [
        {
          name: 'get_local_storage',
          description: 'Get value from localStorage',
          parameters: ['key'],
          returns: 'string | null',
          example: "get_local_storage('user_preferences')"
        },
        {
          name: 'set_local_storage', 
          description: 'Set value in localStorage',
          parameters: ['key', 'value'],
          example: "set_local_storage('theme', 'dark')"
        },
        {
          name: 'remove_local_storage',
          description: 'Remove key from localStorage', 
          parameters: ['key'],
          example: "remove_local_storage('temp_data')"
        },
        {
          name: 'clear_local_storage',
          description: 'Clear all localStorage data',
          parameters: [],
          example: 'clear_local_storage()'
        }
      ],
      auth: [
        {
          name: 'check_session',
          description: 'Check if user is authenticated',
          parameters: [],
          returns: 'boolean',
          example: 'check_session()'
        },
        {
          name: 'get_current_user',
          description: 'Get current user information',
          parameters: [],
          returns: 'User | null',
          example: 'get_current_user()'
        },
        {
          name: 'sign_out',
          description: 'Sign out current user',
          parameters: [],
          example: 'sign_out()'
        }
      ],
      theme: [
        {
          name: 'toggle_theme',
          description: 'Switch between light and dark theme',
          parameters: [],
          example: 'toggle_theme()'
        },
        {
          name: 'set_theme',
          description: 'Set specific theme',
          parameters: ['theme'],
          example: "set_theme('dark')"
        },
        {
          name: 'get_current_theme',
          description: 'Get current theme setting',
          parameters: [],
          returns: 'string',
          example: 'get_current_theme()'
        }
      ],
      notifications: [
        {
          name: 'show_toast',
          description: 'Display toast notification using Sonner',
          parameters: ['message', 'type?', 'options?'],
          example: "show_toast('Task created successfully', 'success')"
        },
        {
          name: 'show_alert',
          description: 'Display alert dialog for confirmation',
          parameters: ['message', 'title?', 'confirmText?'],
          returns: 'Promise<boolean>',
          example: "show_alert('Delete this task?', 'Confirm', 'Delete')"
        },
        {
          name: 'show_loading',
          description: 'Display loading indicator',
          parameters: ['message?'],
          example: "show_loading('Saving changes...')"
        },
        {
          name: 'hide_loading',
          description: 'Hide loading indicator',
          parameters: [],
          example: 'hide_loading()'
        }
      ]
    }
  };
  
  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'static-tools.json'),
    JSON.stringify(manifest, null, 2)
  );
  
  const totalTools = Object.values(manifest.categories).flat().length;
  console.log(`✅ Generated ${totalTools} static tools`);
  return manifest;
}

/**
 * Extract @tool annotations from file content
 */
function extractToolAnnotations(content, filepath) {
  const tools = [];
  // Updated regex to handle our @tool annotation format
  const toolRegex = /\/\*\*\s*\n\s*\*\s*@tool\s+(\w+)\s*\n((?:\s*\*.*\n)*?)\s*\*\//g;
  
  let match;
  while ((match = toolRegex.exec(content)) !== null) {
    const [, toolName, docBlock] = match;
    
    // Parse JSDoc-style comments
    const description = extractDocValue(docBlock, 'description');
    const params = extractDocParams(docBlock);
    const returns = extractDocValue(docBlock, 'returns');
    const context = extractDocValue(docBlock, 'context');
    
    tools.push({
      name: toolName,
      description,
      parameters: params,
      returns,
      context,
      file: filepath.replace(process.cwd(), ''),
      type: 'api'
    });
  }
  
  return tools;
}

/**
 * Extract UI semantic tools from component content
 */
function extractUISemanticTools(content, filepath) {
  const tools = [];
  
  // Look for elements with data-tool attributes
  const dataToolRegex = /data-tool-action=["']([^"']+)["']/g;
  const ariaLabelRegex = /aria-label=["']([^"']+)["']/g;
  
  let match;
  while ((match = dataToolRegex.exec(content)) !== null) {
    const [, action] = match;
    
    // Try to find corresponding aria-label
    const context = content.slice(Math.max(0, match.index - 200), match.index + 200);
    const ariaMatch = ariaLabelRegex.exec(context);
    const description = ariaMatch ? ariaMatch[1] : `Perform ${action} action`;
    
    tools.push({
      name: action.replace(/\./g, '_'),
      action: action,
      description,
      file: filepath.replace(process.cwd(), ''),
      type: 'ui_semantic'
    });
  }
  
  return tools;
}

/**
 * Helper functions
 */
function getCategoryFromPath(filepath) {
  const parts = filepath.split('/');
  if (parts.includes('api')) {
    const apiIndex = parts.indexOf('api');
    return parts[apiIndex + 1] || 'general';
  }
  return 'general';
}

function categorizeUITool(tool) {
  const action = tool.action.toLowerCase();
  if (action.includes('button') || action.includes('click')) return 'buttons';
  if (action.includes('modal') || action.includes('dialog')) return 'modals';
  if (action.includes('form') || action.includes('submit')) return 'forms';
  if (action.includes('tree') || action.includes('expand') || action.includes('collapse')) return 'trees';
  if (action.includes('tab') || action.includes('switch')) return 'tabs';
  if (action.includes('navigate') || action.includes('route')) return 'navigation';
  return 'interactions';
}

function pagesFileToRoute(filepath) {
  const route = filepath
    .replace('pages', '')
    .replace(/\.(js|jsx|ts|tsx)$/, '')
    .replace(/\/index$/, '') || '/';
    
  return {
    path: route,
    file: filepath,
    dynamic: route.includes('[') && route.includes(']'),
    params: extractRouteParams(route)
  };
}

function appFileToRoute(filepath) {
  const route = filepath
    .replace('app', '')
    .replace(/\/page\.(js|jsx|ts|tsx)$/, '') || '/';
    
  return {
    path: route,
    file: filepath,
    dynamic: route.includes('[') && route.includes(']'),
    params: extractRouteParams(route)
  };
}

function extractRouteParams(route) {
  const matches = route.match(/\[([^\]]+)\]/g);
  return matches ? matches.map(m => m.slice(1, -1)) : [];
}

function extractDocValue(docBlock, key) {
  const regex = new RegExp(`\\*\\s*@${key}\\s+(.+)`, 'i');
  const match = docBlock.match(regex);
  return match ? match[1].trim() : '';
}

function extractDocParams(docBlock) {
  const params = [];
  // Supports `{type} name`, `{type} [name]`, and `{type} [name=default]`.
  const paramRegex = /\*\s*@param\s+\{([^}]+)\}\s+(?:\[([^\]]+)\]|([^\s]+))\s*-?\s*(.*)/g;
  
  let match;
  while ((match = paramRegex.exec(docBlock)) !== null) {
    const [, rawType, bracketedName, plainName, rawDescription] = match;
    const identifier = (bracketedName ?? plainName ?? '').trim();
    if (!identifier) continue;

    const equalsIndex = identifier.indexOf('=');
    const name = (equalsIndex >= 0 ? identifier.slice(0, equalsIndex) : identifier).trim();

    // Nested JSDoc params (e.g. `options.foo`) describe properties of an
    // object param that is already declared; they are not top-level tool args.
    if (!name || name.includes('.')) continue;

    const isOptional = bracketedName !== undefined || equalsIndex >= 0 || rawType.trim().endsWith('?');
    const schema = jsDocTypeToJsonSchema(rawType);

    params.push({
      name,
      ...schema,
      description: rawDescription.trim(),
      required: !isOptional
    });
  }
  
  return params;
}

/**
 * Generate AI assistant tool registry with implementations
 */
async function generateAIToolRegistry(apiManifest, metaManifest, routerManifest, staticManifest) {
  console.log('🤖 Generating AI assistant tool registry...');
  
  const registry = {
    generated: new Date().toISOString(),
    categories: {},
    implementations: {}
  };
  
  // Process API tools
  Object.entries(apiManifest.tools).forEach(([category, tools]) => {
    if (!registry.categories[category]) registry.categories[category] = [];
    
    tools.forEach(tool => {
      const registryTool = {
        name: tool.name,
        description: tool.description,
        parameters: convertToAIFormat(tool.parameters),
        type: 'api',
        endpoint: deriveEndpointFromFile(tool.file),
        method: deriveMethodFromName(tool.name)
      };
      
      registry.categories[category].push(registryTool);
    });
  });
  
  // Process meta tools  
  Object.entries(metaManifest.tools).forEach(([category, tools]) => {
    const metaCategory = `meta_${category}`;
    if (!registry.categories[metaCategory]) registry.categories[metaCategory] = [];
    
    tools.forEach(tool => {
      const registryTool = {
        name: tool.name,
        description: tool.description, 
        parameters: convertToAIFormat(tool.parameters),
        type: 'meta',
        module: tool.file.replace('.js', ''),
        function: tool.name
      };
      
      registry.categories[metaCategory].push(registryTool);
    });
  });
  
  // Process router tools
  registry.categories.navigation = [
    {
      name: 'navigate_to_route',
      description: 'Navigate to any application route',
      parameters: {
        path: { type: 'string', required: true, description: 'Route path to navigate to' },
        query: { type: 'object', required: false, description: 'Query parameters' }
      },
      type: 'router'
    },
    {
      name: 'go_back',
      description: 'Navigate back in browser history',
      parameters: {},
      type: 'router'
    }
  ];
  
  // Process static tools
  Object.entries(staticManifest.categories).forEach(([category, tools]) => {
    const staticCategory = `system_${category}`;
    if (!registry.categories[staticCategory]) registry.categories[staticCategory] = [];
    
    tools.forEach(tool => {
      const registryTool = {
        name: tool.name,
        description: tool.description,
        parameters: convertParametersToObject(tool.parameters || []),
        type: 'system',
        category: category
      };
      
      registry.categories[staticCategory].push(registryTool);
    });
  });
  
  // Add available routes for reference
  registry.routes = routerManifest.routes.map(route => ({
    path: route.path,
    dynamic: route.dynamic,
    params: route.params
  }));
  
  assertValidToolSchemas(Object.values(registry.categories).flat(), 'ai-tool-registry');

  fs.writeFileSync(
    path.join(MANIFEST_DIR, 'ai-tool-registry.json'),
    JSON.stringify(registry, null, 2)
  );
  
  const totalTools = Object.values(registry.categories).flat().length;
  console.log(`✅ Generated AI tool registry with ${totalTools} tools across ${Object.keys(registry.categories).length} categories`);
  return registry;
}

function convertToAIFormat(parameters) {
  if (!Array.isArray(parameters)) return {};
  
  const formatted = {};
  parameters.forEach(param => {
    const { name, required, description, ...schema } = param;
    formatted[name] = normalizeSchemaValue({
      ...schema,
      required,
      description
    });
  });
  return formatted;
}

function convertParametersToObject(parameters) {
  if (!Array.isArray(parameters)) return {};
  
  const formatted = {};
  parameters.forEach(param => {
    formatted[param] = {
      type: 'string',
      required: !param.includes('?'),
      description: `${param} parameter`
    };
  });
  return formatted;
}

function deriveEndpointFromFile(filepath) {
  return filepath.replace('app', '').replace('/route.js', '');
}

function deriveMethodFromName(toolName) {
  if (toolName.startsWith('create') || toolName.startsWith('add')) return 'POST';
  if (toolName.startsWith('update') || toolName.startsWith('edit')) return 'PUT';
  if (toolName.startsWith('delete') || toolName.startsWith('remove')) return 'DELETE';
  return 'GET';
}

/**
 * Build route-component dependency map
 */
async function buildRouteComponentMap() {
  const routeMap = {};
  
  // Scan page files for component imports
  const pageFiles = await glob('app/**/page.{js,jsx,ts,tsx}', { cwd: process.cwd() });
  
  for (const file of pageFiles) {
    const route = file.replace('app', '').replace('/page.jsx', '').replace('/page.js', '') || '/';
    const content = fs.readFileSync(file, 'utf8');
    
    // Extract component imports
    const imports = extractComponentImports(content);
    routeMap[route] = imports;
  }
  
  return routeMap;
}

/**
 * Extract component imports from page file
 */
function extractComponentImports(content) {
  const components = [];
  
  // Find import statements
  const importRegex = /import\s+(?:\{[^}]*\}|\w+)\s+from\s+['"]@?\/components\/([^'"]+)['"]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    const componentPath = match[1];
    const componentName = path.basename(componentPath);
    components.push(componentName);
  }
  
  // Also find direct component usage in JSX
  const jsxRegex = /<(\w+)(?:\s|>)/g;
  while ((match = jsxRegex.exec(content)) !== null) {
    const componentName = match[1];
    if (componentName[0].toUpperCase() === componentName[0]) {
      components.push(componentName);
    }
  }
  
  return [...new Set(components)]; // Remove duplicates
}

/**
 * Find routes that use a specific component
 */
function findRoutesUsingComponent(componentName, routeComponentMap) {
  const routes = [];
  
  Object.entries(routeComponentMap).forEach(([route, components]) => {
    if (components.some(comp => comp.includes(componentName))) {
      routes.push(route);
    }
  });
  
  return routes.length > 0 ? routes : ['/']; // Default to root if not found
}

/**
 * Main generation function
 */
async function generateAllManifests() {
  console.log('🚀 Generating tool manifests...\n');
  
  try {
    const [apiManifest, uiManifest, routerManifest, metaManifest, staticManifest] = await Promise.all([
      generateAPIToolsManifest(),
      generateUIToolsManifest(), 
      generateRouterToolsManifest(),
      generateMetaToolsManifest(),
      generateStaticToolsManifest()
    ]);
    
    // Generate master manifest
    const masterManifest = {
      generated: new Date().toISOString(),
      version: '1.0.0',
      summary: {
        api_tools: apiManifest.total_tools,
        ui_tools: uiManifest.total_tools,
        routes: routerManifest.total_routes,
        meta_tools: metaManifest.total_tools,
        static_tools: Object.values(staticManifest.categories).flat().length
      },
      manifests: {
        api: 'api-tools.json',
        ui: 'ui-tools.json', 
        router: 'router-tools.json',
        meta: 'meta-tools.json',
        static: 'static-tools.json'
      }
    };
    
    // Generate AI assistant tool registry
    await generateAIToolRegistry(apiManifest, metaManifest, routerManifest, staticManifest);
    
    fs.writeFileSync(
      path.join(MANIFEST_DIR, 'master-manifest.json'),
      JSON.stringify(masterManifest, null, 2)
    );
    
    console.log('\n🎉 Tool manifest generation complete!');
    console.log(`📊 Summary:`);
    console.log(`   API Tools: ${masterManifest.summary.api_tools}`);
    console.log(`   UI Tools: ${masterManifest.summary.ui_tools}`);
    console.log(`   Routes: ${masterManifest.summary.routes}`);
    console.log(`   Meta Tools: ${masterManifest.summary.meta_tools}`);
    console.log(`   Static Tools: ${masterManifest.summary.static_tools}`);
    console.log(`   Total: ${Object.values(masterManifest.summary).reduce((a, b) => a + b, 0)}`);
    
  } catch (error) {
    console.error('❌ Error generating manifests:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  generateAllManifests();
}

module.exports = { generateAllManifests };