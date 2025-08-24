import { NextResponse } from 'next/server'
import { supportService } from '@/lib/services/support'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool add_support_reply
 * @description Add a reply to a support ticket
 * @param {string} id - Support ticket ID
 * @param {string} content - Reply content
 * @param {boolean} [is_internal] - Whether this is an internal admin note
 * @returns {Object} Created reply object
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const reply = await supportService.addReply(session.user.id, params.id, data)

    return NextResponse.json(reply, { status: 201 })
  } catch (error) {
    console.error('Add support reply error:', error)
    return NextResponse.json(
      { error: 'Failed to add reply' },
      { status: 500 }
    )
  }
}