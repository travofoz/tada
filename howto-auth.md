# Authentication Process Documentation

## Working Authentication Flow

### Prerequisites
- Server running on `http://0.0.0.0:3700`
- Correct `.env.local` configuration with `NEXTAUTH_URL=http://0.0.0.0:3700`

### Step 1: GET signin page to collect initial cookies
```bash
curl -c /tmp/auth.txt -s http://0.0.0.0:3700/api/auth/signin -o /dev/null
```

### Step 2: POST credentials using collected cookies to get session token
```bash
curl -b /tmp/auth.txt -c /tmp/auth.txt \
  -X POST http://0.0.0.0:3700/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "email=admin@admin.com&password=admin123&csrfToken=<CSRF_FROM_COOKIES>" \
  -L
```

### Step 3: Use session token for API calls
```bash
curl -b /tmp/auth.txt -H "Accept: application/json" http://0.0.0.0:3700/api/tools
```

## Critical Fixes Made

### 1. NextAuth URL Configuration
**Problem**: NextAuth redirecting to `localhost:3000` instead of `0.0.0.0:3700`
**Fix**: Added `NEXTAUTH_URL=http://0.0.0.0:3700` to `.env.local`

### 2. SQL Parameter Bug in User Service
**Problem**: `findByEmail` function had incorrect parameter order causing SQL syntax error
**Fix**: Fixed parameter order in `/var/www/tada/lib/services/users.js:75-78`
```javascript
// BEFORE (broken):
return tadaDb.system.selectOne('users',
  'SELECT * FROM users WHERE email = @email',
  { email: email.toLowerCase() }
);

// AFTER (fixed):
return tadaDb.system.selectOne(
  'SELECT * FROM users WHERE email = @email',
  { email: email.toLowerCase() }
);
```

## Successful Result
Authentication produces `next-auth.session-token` in cookies and enables access to protected API endpoints. Tool discovery endpoint returns 134 tools across 32 categories.