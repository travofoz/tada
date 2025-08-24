import { NextResponse } from 'next/server'
import { settingsService } from '@/lib/services/settings'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_settings
 * @description Get user/team/org settings
 * @param {string} [context] - Context (user, team, org, system)
 * @param {string} [team_id] - Team ID for team settings
 * @param {string} [org_id] - Organization ID for org settings
 * @param {string} [key] - Specific setting key to retrieve
 * @returns {Object} Settings object or specific setting value
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const context = searchParams.get('context') || 'user'
    const team_id = searchParams.get('team_id')
    const org_id = searchParams.get('org_id')
    const key = searchParams.get('key')

    const settings = await settingsService.get(session.user.id, {
      context,
      team_id,
      org_id,
      key
    })

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Get settings error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

/**
 * @tool update_settings
 * @description Update user/team/org settings
 * @param {Object} settings - Settings object with key-value pairs
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team settings
 * @param {string} [org_id] - Organization ID for org settings
 * @returns {Object} Updated settings
 */
export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const settings = await settingsService.update(session.user.id, data)

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Update settings error:', error)
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    )
  }
}