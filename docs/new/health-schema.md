# Health Check Schema Documentation

## Overview

The `/api/health` endpoint provides infrastructure-grade health monitoring for status dashboards and monitoring systems. It follows a standardized schema for consistent health reporting across services.

## Schema Location

**JSON Schema**: `/public/schemas/health-schema.json`

## Response Format

### Status Levels

- `healthy` - All checks passing, service fully operational
- `degraded` - Some non-critical checks failing, service partially operational  
- `unhealthy` - Critical checks failing, service not operational

### HTTP Status Codes

- `200` - Service is healthy or degraded
- `503` - Service is unhealthy

### Core Response Structure

```json
{
  "status": "healthy|degraded|unhealthy",
  "timestamp": "2025-08-25T19:30:00.000Z",
  "environment": "development|staging|production", 
  "service": "service-name",
  "version": "1.0.0",
  "uptime": {
    "milliseconds": 3600000,
    "seconds": 3600,
    "minutes": 60,
    "hours": 1,
    "formatted": "1h 0m 0s",
    "process_uptime": 3600
  },
  "system": {
    "nodeVersion": "v20.0.0",
    "platform": "linux", 
    "arch": "x64",
    "pid": 12345,
    "memory": {
      "used": 45,
      "total": 60,
      "external": 5,
      "rss": 80
    },
    "cpu": {
      "user": 1000000,
      "system": 500000
    },
    "uptime": 3600
  },
  "checks": {
    "database": { "status": "up" },
    "disk": { "status": "up", "available": true }
  },
  "metadata": {
    "region": "us-east-1",
    "hostname": "web-01", 
    "instance_id": "i-1234567890abcdef0"
  }
}
```

## Health Checks

### Database Check
- Verifies database connectivity
- Tests basic query execution
- Returns error details on failure

### Disk Check  
- Verifies filesystem access
- Checks working directory accessibility
- Future: disk space monitoring

## Failed Checks

When status is `degraded` or `unhealthy`, a `failed_checks` array is included:

```json
{
  "failed_checks": [
    {
      "name": "database",
      "error": "Connection timeout"
    }
  ]
}
```

## Usage Examples

### Infrastructure Monitoring
```bash
curl -H "Accept: application/json" https://api.mycompany.com/health
```

### Status Page Integration
```javascript
// Check service health
const response = await fetch('/api/health')
const health = await response.json()

// Display status
const statusColor = {
  healthy: 'green',
  degraded: 'yellow', 
  unhealthy: 'red'
}[health.status]
```

### Kubernetes Readiness Probe
```yaml
readinessProbe:
  httpGet:
    path: /api/health
    port: 3700
  initialDelaySeconds: 10
  periodSeconds: 5
```

## Pattern Replication

To replicate this pattern for other services:

1. **Create the schema**: Define JSON schema in `/public/schemas/`
2. **Implement endpoint**: Follow the three-tier status model
3. **Add health checks**: Database, external services, filesystem
4. **Include metadata**: Region, hostname, instance info
5. **Document usage**: Create docs in `/docs/new/`

### Template Health Check Function

```javascript
async function checkExternalService() {
  try {
    const startTime = Date.now()
    // Perform check
    const response = await fetch('https://external-api.com/ping')
    const responseTime = Date.now() - startTime
    
    return response.ok 
      ? { status: 'up', response_time: responseTime }
      : { status: 'down', error: `HTTP ${response.status}`, response_time: responseTime }
  } catch (error) {
    return { status: 'down', error: error.message }
  }
}
```

## Environment Variables

Set these for proper metadata:

```bash
REGION=us-east-1
HOSTNAME=web-01  
INSTANCE_ID=i-1234567890abcdef0
NODE_ENV=production
```

## Headers

The endpoint sets appropriate caching headers:

```
Cache-Control: no-cache, no-store, must-revalidate
Pragma: no-cache
Expires: 0
X-Health-Status: healthy
```

This ensures real-time health status for monitoring systems.