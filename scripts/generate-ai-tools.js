#!/usr/bin/env node

/**
 * Generate AI Assistant Tools from @tool JSDoc Comments
 * Scans API routes and database functions for @tool annotations
 * Generates tools array for AI assistant
 */

import fs from 'fs';
import path from 'path';
import toolSchema from '../lib/tool-schema.js';

const {
  jsDocTypeToJsonSchema,
  normalizeSchemaValue,
  assertValidToolSchemas
} = toolSchema;

function findApiFiles(dir = 'app/api') {
  const files = [];
  
  function walk(currentPath) {
    const items = fs.readdirSync(currentPath);
    for (const item of items) {
      const itemPath = path.join(currentPath, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isDirectory()) {
        walk(itemPath);
      } else if (item === 'route.js') {
        files.push(itemPath);
      }
    }
  }
  
  walk(dir);
  return files;
}

async function extractToolsFromCode() {
  const tools = [];
  
  // Find all API route files
  const apiFiles = findApiFiles();
  
  for (const file of apiFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    
    // Extract @tool blocks
    const toolRegex = /\/\*\*\s*\n\s*\*\s*@tool\s+(\w+)\s*\n([\s\S]*?)\*\//g;
    let match;
    
    while ((match = toolRegex.exec(content)) !== null) {
      const toolName = match[1];
      const docBlock = match[2];
      
      // Parse the documentation
      const description = docBlock.match(/\*\s*@description\s+(.+)/)?.[1] || '';
      const params = [];
      const returns = docBlock.match(/\*\s*@returns\s+(.+)/)?.[1] || '';
      
      // Extract parameters
      const paramRegex = /\*\s*@param\s+\{([^}]+)\}\s+(?:\[([^\]]+)\]|([^\s]+))\s*-?\s*(.*)/g;
      let paramMatch;
      
      while ((paramMatch = paramRegex.exec(docBlock)) !== null) {
        const rawType = paramMatch[1];
        const bracketedName = paramMatch[2];
        const plainName = paramMatch[3];
        const desc = paramMatch[4].trim();
        const identifier = (bracketedName ?? plainName ?? '').trim();
        if (!identifier) continue;

        const equalsIndex = identifier.indexOf('=');
        const name = (equalsIndex >= 0 ? identifier.slice(0, equalsIndex) : identifier).trim();
        if (!name || name.includes('.')) continue;

        const optional = bracketedName !== undefined || equalsIndex >= 0 || rawType.trim().endsWith('?');
        const schema = jsDocTypeToJsonSchema(rawType);
        
        params.push({
          name,
          ...schema,
          description: desc,
          required: !optional
        });
      }
      
      // Generate tool object
      const tool = {
        name: toolName,
        description,
        parameters: {},
        endpoint: getEndpointFromFile(file),
        method: getMethodFromContent(content)
      };
      
      // Add parameters
      params.forEach(param => {
        const { name, description, required, ...schema } = param;
        tool.parameters[name] = normalizeSchemaValue({
          ...schema,
          description,
          required
        });
      });
      
      tools.push(tool);
    }
  }
  
  assertValidToolSchemas(tools, 'generated-ai-tools');
  return tools;
}

function getEndpointFromFile(filePath) {
  // Convert app/api/projects/route.js -> /api/projects
  const parts = filePath.split('/');
  const apiIndex = parts.indexOf('api');
  const endpointParts = parts.slice(apiIndex);
  endpointParts.pop(); // Remove route.js
  return '/' + endpointParts.join('/');
}

function getMethodFromContent(content) {
  if (content.includes('export async function GET')) return 'GET';
  if (content.includes('export async function POST')) return 'POST';
  if (content.includes('export async function PUT')) return 'PUT';
  if (content.includes('export async function DELETE')) return 'DELETE';
  return 'GET';
}

async function generateAITools() {
  console.log('🔍 Scanning for @tool annotations...');
  
  const tools = await extractToolsFromCode();
  
  console.log(`✅ Found ${tools.length} tools:`);
  tools.forEach(tool => {
    console.log(`  - ${tool.name}: ${tool.description}`);
  });
  
  // Generate the tools file
  const toolsCode = `// Auto-generated AI Assistant Tools
// Generated from @tool JSDoc comments in API routes

export const generatedTools = [
${tools.map(tool => {
  const params = Object.keys(tool.parameters).length > 0 
    ? JSON.stringify(tool.parameters, null, 6).replace(/^/gm, '    ')
    : '{}';
    
  return `  {
    name: '${tool.name}',
    description: '${tool.description}',
    endpoint: '${tool.endpoint}',
    method: '${tool.method}',
    parameters: ${params},
    implementation: async (params) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) queryParams.set(key, value.toString());
      });
      
      const response = await fetch(\`${tool.endpoint}?\${queryParams}\`);
      if (!response.ok) throw new Error(\`${tool.name} failed: \${response.status}\`);
      
      const data = await response.json();
      return data;
    }
  }`;
}).join(',\n')}
];`;

  fs.writeFileSync('lib/generated-ai-tools.js', toolsCode);
  console.log('📝 Generated lib/generated-ai-tools.js');
}

// Run the generator
generateAITools().catch(console.error);