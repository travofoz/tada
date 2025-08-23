#!/bin/bash

echo "🚀 Deploying AI Assistant Tools Worker to Cloudflare..."

cd cloudflare-workers

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "Installing Wrangler CLI..."
    npm install -g wrangler
fi

# Deploy the AI Assistant worker
echo "Deploying AI Assistant Tools worker..."
wrangler deploy --config ai-assistant-wrangler.toml

echo "✅ AI Assistant Tools Worker deployed!"
echo "URL: https://ai-assistant-tools.travis-522.workers.dev"
echo ""
echo "Test with:"
echo 'curl -X POST "https://ai-assistant-tools.travis-522.workers.dev" \'
echo '  -H "Content-Type: application/json" \'
echo '  -H "Authorization: bearer tada-ai-2024" \'
echo '  -d '"'"'{"messages": [{"role": "user", "content": "Hello"}], "tools": [], "baseUrl": "http://localhost:3000", "sessionToken": "test"}'"'"''