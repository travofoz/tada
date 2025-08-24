import { NextResponse } from 'next/server'
import { analyticsService } from '@/lib/services/analytics'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

/**
 * @tool get_analytics_dashboard
 * @description Get analytics dashboard data including task completion rates, time tracking, and project progress
 * @param {string} period - Time period for analytics (day, week, month, quarter, year)
 * @param {string} [context] - Analytics context (user, team, org)
 * @param {string} [team_id] - Team ID for team analytics
 * @param {string} [org_id] - Organization ID for org analytics
 * @returns {Object} Analytics dashboard with charts, metrics, and insights
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'week'
    const context = searchParams.get('context') || 'user'
    const team_id = searchParams.get('team_id')
    const org_id = searchParams.get('org_id')

    const analytics = await analyticsService.getDashboard(session.user.id, {
      period,
      context,
      team_id,
      org_id
    })

    return NextResponse.json(analytics)
  } catch (error) {
    console.error('Analytics dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    )
  }
}