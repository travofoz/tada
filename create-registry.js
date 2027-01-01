import fs from 'fs';
import { generatedTools } from './lib/generated-ai-tools.js';
import toolSchema from './lib/tool-schema.js';

const { normalizeTools, assertValidToolSchemas } = toolSchema;
const normalizedTools = normalizeTools(generatedTools);
assertValidToolSchemas(normalizedTools, 'create-registry');

// Group tools by category based on their endpoints
const categories = {};
const routes = [];

normalizedTools.forEach(tool => {
  const endpoint = tool.endpoint;
  
  // Extract category from endpoint (e.g., /api/projects -> projects)
  const pathParts = endpoint.split('/').filter(p => p);
  const category = pathParts[1] || 'general'; // Skip 'api', use next part
  
  if (!categories[category]) {
    categories[category] = [];
  }
  
  categories[category].push(tool);
  
  // Add to routes if unique
  if (!routes.find(r => r.path === endpoint)) {
    routes.push({
      path: endpoint,
      method: tool.method,
      dynamic: endpoint.includes('[') || endpoint.includes(':')
    });
  }
});

const registry = {
  version: "1.0.0",
  generated: new Date().toISOString(),
  categories,
  routes,
  total_tools: normalizedTools.length
};

// Ensure directory exists
fs.mkdirSync('public/manifests', { recursive: true });

// Write registry
fs.writeFileSync('public/manifests/ai-tool-registry.json', JSON.stringify(registry, null, 2));

console.log('✅ Created registry with categories:', Object.keys(categories));
console.log('📊 Tools per category:');
Object.entries(categories).forEach(([cat, tools]) => {
  console.log(`  ${cat}: ${tools.length} tools`);
});
