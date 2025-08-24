import { NextResponse } from 'next/server'
import { commentsService } from '@/lib/services/comments'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_comment
 * @description Get a specific comment by ID
 * @param {string} id - Comment ID
 * @returns {Object} Comment object
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const comment = await commentsService.getById(session.user.id, params.id)
    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 })
    }

    return NextResponse.json(comment)
  } catch (error) {
    console.error('Get comment error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch comment' },
      { status: 500 }
    )
  }
}

/**
 * @tool update_comment
 * @description Update an existing comment
 * @param {string} id - Comment ID
 * @param {string} content - Updated comment content
 * @returns {Object} Updated comment object
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const comment = await commentsService.update(session.user.id, params.id, data)

    return NextResponse.json(comment)
  } catch (error) {
    console.error('Update comment error:', error)
    return NextResponse.json(
      { error: 'Failed to update comment' },
      { status: 500 }
    )
  }
}

/**
 * @tool delete_comment
 * @description Delete a comment by ID
 * @param {string} id - Comment ID
 * @returns {Object} Success confirmation
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await commentsService.delete(session.user.id, params.id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete comment error:', error)
    return NextResponse.json(
      { error: 'Failed to delete comment' },
      { status: 500 }
    )
  }
}