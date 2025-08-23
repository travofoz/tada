#!/bin/bash

echo "🚀 Deploying TADA AI Worker to Cloudflare..."

cd cloudflare-workers

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "Installing Wrangler CLI..."
    npm install -g wrangler
fi

# Deploy to development first
echo "Deploying to development environment..."
wrangler deploy --env development

echo "✅ AI Worker deployed!"
echo "Test with:"
echo "curl https://tada-ai-estimator-dev.YOUR_NAME.workers.dev/"
echo ""
echo "For production deployment, run:"
echo "wrangler deploy"