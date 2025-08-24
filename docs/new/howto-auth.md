# Authentication Process Documentation

## Working Authentication Flow

### Prerequisites
- Server running on `http://159.203.92.45:3700`
- Correct `.env.local` configuration with `NEXTAUTH_URL=http://159.203.92.45:3700`

### Step 1: GET CSRF token from JSON endpoint
```bash
curl -c /tmp/auth.txt -s http://159.203.92.45:3700/api/auth/csrf
CSRF_TOKEN=$(curl -s http://159.203.92.45:3700/api/auth/csrf | jq -r .csrfToken)
```

### Step 2: POST credentials using CSRF token from JSON response
```bash
curl -b /tmp/auth.txt -c /tmp/auth.txt \
  -X POST http://159.203.92.45:3700/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "Origin: http://159.203.92.45:3700" \
  -H "Referer: http://159.203.92.45:3700/auth/login" \
  -H "User-Agent: Mozilla/5.0" \
  -d "email=tada@meatspace.lol&password=stream shark palace mango&csrfToken=$CSRF_TOKEN"
```

### Step 3: Use session token for API calls
```bash
curl -b /tmp/auth.txt -H "Accept: application/json" http://159.203.92.45:3700/api/tools
```

## Critical Requirements

### 1. CSRF Token Source
**MUST** use CSRF token from JSON response at `/api/auth/csrf`, NOT from cookie values

### 2. Required Headers
- **Origin**: `http://159.203.92.45:3700`
- **Referer**: `http://159.203.92.45:3700/auth/login` 
- **User-Agent**: Any browser user agent
- **Content-Type**: `application/x-www-form-urlencoded`

### 3. Correct Credentials
- **Email**: `tada@meatspace.lol`
- **Password**: `stream shark palace mango` (spaces, no quotes)

### 4. NEXTAUTH_URL Configuration
**MUST** match the server IP in `.env.local`: `NEXTAUTH_URL=http://159.203.92.45:3700`

## Successful Result
Authentication produces `next-auth.session-token` in cookies. A successful POST returns HTTP 200, not 302 redirects. The session token enables access to all protected API endpoints.

## Complete Working Script
```bash
#!/bin/bash
# Get CSRF token
curl -c /tmp/auth.txt -s http://159.203.92.45:3700/api/auth/csrf -o /dev/null
CSRF_TOKEN=$(curl -s http://159.203.92.45:3700/api/auth/csrf | jq -r .csrfToken)

# Authenticate
curl -b /tmp/auth.txt -c /tmp/auth.txt \
  -X POST http://159.203.92.45:3700/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "Origin: http://159.203.92.45:3700" \
  -H "Referer: http://159.203.92.45:3700/auth/login" \
  -H "User-Agent: Mozilla/5.0" \
  -d "email=tada@meatspace.lol&password=stream shark palace mango&csrfToken=$CSRF_TOKEN" \
  -s

# Test API access
curl -b /tmp/auth.txt -H "Accept: application/json" http://159.203.92.45:3700/api/tools
```