import { NextRequest, NextResponse } from 'next/server'
import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

const startTime = Date.now()

async function checkDatabase() {
  try {
    // Check main database
    const mainDbPath = path.join(process.cwd(), 'tada.db')
    if (!fs.existsSync(mainDbPath)) {
      return { status: 'down', error: 'Main database file not found' }
    }
    
    const db = new Database(mainDbPath)
    const result = db.prepare('SELECT 1 as test').get()
    db.close()
    
    return result ? { status: 'up' } : { status: 'down', error: 'Database query failed' }
  } catch (error) {
    return { status: 'down', error: error.message }
  }
}

async function checkDiskSpace() {
  try {
    const stats = fs.statSync(process.cwd())
    return { status: 'up', available: true }
  } catch (error) {
    return { status: 'down', error: error.message }
  }
}

async function getSystemMetrics() {
  const usage = process.memoryUsage()
  const cpuUsage = process.cpuUsage()
  
  return {
    memory: {
      used: Math.round(usage.heapUsed / 1024 / 1024),
      total: Math.round(usage.heapTotal / 1024 / 1024),
      external: Math.round(usage.external / 1024 / 1024),
      rss: Math.round(usage.rss / 1024 / 1024)
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system
    },
    uptime: process.uptime()
  }
}

export async function GET(request) {
  const timestamp = new Date().toISOString()
  const uptime = Date.now() - startTime
  const uptimeSeconds = Math.floor(uptime / 1000)
  const uptimeMinutes = Math.floor(uptimeSeconds / 60)
  const uptimeHours = Math.floor(uptimeMinutes / 60)
  
  try {
    // Run health checks
    const [databaseCheck, diskCheck, systemMetrics] = await Promise.all([
      checkDatabase(),
      checkDiskSpace(),
      getSystemMetrics()
    ])

    // Determine overall status
    const checks = { database: databaseCheck, disk: diskCheck }
    const failedChecks = Object.entries(checks).filter(([_, check]) => check.status !== 'up')
    
    let overallStatus = 'healthy'
    let httpStatus = 200
    
    if (failedChecks.length > 0) {
      overallStatus = failedChecks.length === Object.keys(checks).length ? 'unhealthy' : 'degraded'
      httpStatus = overallStatus === 'unhealthy' ? 503 : 200
    }

    const healthData = {
      status: overallStatus,
      timestamp,
      environment: process.env.NODE_ENV || 'development',
      service: 'tada',
      version: process.env.npm_package_version || '0.1.0',
      uptime: {
        milliseconds: uptime,
        seconds: uptimeSeconds,
        minutes: uptimeMinutes,
        hours: uptimeHours,
        formatted: `${uptimeHours}h ${uptimeMinutes % 60}m ${uptimeSeconds % 60}s`,
        process_uptime: Math.floor(process.uptime())
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        pid: process.pid,
        ...systemMetrics
      },
      checks,
      metadata: {
        region: process.env.REGION || 'unknown',
        hostname: process.env.HOSTNAME || 'unknown',
        instance_id: process.env.INSTANCE_ID || process.pid.toString()
      }
    }

    // Add failed checks summary for monitoring
    if (failedChecks.length > 0) {
      healthData.failed_checks = failedChecks.map(([name, check]) => ({
        name,
        error: check.error
      }))
    }

    return NextResponse.json(healthData, { 
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Health-Status': overallStatus
      }
    })
  } catch (error) {
    return NextResponse.json(
      { 
        status: 'unhealthy', 
        error: error.message,
        timestamp,
        environment: process.env.NODE_ENV || 'development',
        service: 'tada'
      }, 
      { status: 503 }
    )
  }
}