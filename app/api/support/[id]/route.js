import { NextResponse } from 'next/server'
import { supportService } from '@/lib/services/support'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_support_ticket
 * @description Get a specific support ticket by ID
 * @param {string} id - Support ticket ID
 * @returns {Object} Support ticket object with replies
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticket = await supportService.getById(session.user.id, params.id)
    if (!ticket) {
      return NextResponse.json({ error: 'Support ticket not found' }, { status: 404 })
    }

    return NextResponse.json(ticket)
  } catch (error) {
    console.error('Get support ticket error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch support ticket' },
      { status: 500 }
    )
  }
}

/**
 * @tool update_support_ticket
 * @description Update a support ticket
 * @param {string} id - Support ticket ID
 * @param {string} [subject] - Updated subject
 * @param {string} [description] - Updated description
 * @param {string} [status] - Updated status
 * @param {string} [priority] - Updated priority
 * @returns {Object} Updated support ticket object
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const ticket = await supportService.update(session.user.id, params.id, data)

    return NextResponse.json(ticket)
  } catch (error) {
    console.error('Update support ticket error:', error)
    return NextResponse.json(
      { error: 'Failed to update support ticket' },
      { status: 500 }
    )
  }
}