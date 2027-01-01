# Deployment Notes

## Cloudflare Workers

The Next.js app and Cloudflare Workers deploy separately. Whenever these files change:

- `cloudflare-workers/simple-ai-assistant.js`
- `cloudflare-workers/ai-assistant-tools.js`

the matching worker must be redeployed with Wrangler. The manifests under `public/manifests/` are already valid JSON Schema, but the worker changes that preserve array `items` and defensively normalize legacy schema types only take effect after redeployment.

Authenticate once (headless/remote shells should use device login):

```bash
wrangler login --device
```

Or provide `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the environment. Check with `wrangler whoami`.

Deploy the workers:

```bash
wrangler deploy --config cloudflare-workers/simple-ai-assistant-wrangler.toml --env production
wrangler deploy --config cloudflare-workers/ai-assistant-wrangler.toml --env production
```
