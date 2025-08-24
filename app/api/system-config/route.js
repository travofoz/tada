import { NextResponse } from 'next/server'
import { systemConfigService } from '@/lib/services/system-config'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_system_config
 * @description Get system configuration values
 * @param {string} [key] - Specific config key to retrieve
 * @param {string} [category] - Filter by config category
 * @returns {Object} System configuration object or specific value
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')
    const category = searchParams.get('category')

    const config = await systemConfigService.get({
      key,
      category
    })

    return NextResponse.json(config)
  } catch (error) {
    console.error('Get system config error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system config' },
      { status: 500 }
    )
  }
}

/**
 * @tool update_system_config
 * @description Update system configuration (admin only)
 * @param {string} key - Configuration key
 * @param {string} value - Configuration value
 * @param {string} [description] - Configuration description
 * @returns {Object} Updated configuration
 */
export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const data = await request.json()
    const config = await systemConfigService.update(data)

    return NextResponse.json(config)
  } catch (error) {
    console.error('Update system config error:', error)
    return NextResponse.json(
      { error: 'Failed to update system config' },
      { status: 500 }
    )
  }
}