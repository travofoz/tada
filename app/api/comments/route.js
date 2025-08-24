import { NextResponse } from 'next/server'
import { commentsService } from '@/lib/services/comments'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool list_comments
 * @description List comments for a specific resource
 * @param {string} resource_type - Resource type (project, task)
 * @param {string} resource_id - Resource ID
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Array} Array of comment objects with threading
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const resource_type = searchParams.get('resource_type')
    const resource_id = searchParams.get('resource_id')
    const context = searchParams.get('context') || 'user'
    const team_id = searchParams.get('team_id')
    const org_id = searchParams.get('org_id')

    if (!resource_type || !resource_id) {
      return NextResponse.json(
        { error: 'resource_type and resource_id are required' },
        { status: 400 }
      )
    }

    const comments = await commentsService.list(session.user.id, {
      resource_type,
      resource_id,
      context,
      team_id,
      org_id
    })

    return NextResponse.json(comments)
  } catch (error) {
    console.error('List comments error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    )
  }
}

/**
 * @tool create_comment
 * @description Create a new comment on a resource
 * @param {string} resource_type - Resource type (project, task)
 * @param {string} resource_id - Resource ID
 * @param {string} content - Comment content
 * @param {string} [parent_comment_id] - Parent comment ID for threading
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Object} Created comment object
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const comment = await commentsService.create(session.user.id, data)

    return NextResponse.json(comment, { status: 201 })
  } catch (error) {
    console.error('Create comment error:', error)
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    )
  }
}