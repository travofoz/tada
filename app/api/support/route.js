import { NextResponse } from 'next/server'
import { supportService } from '@/lib/services/support'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool list_support_tickets
 * @description List support tickets for the current user
 * @param {string} [status] - Filter by status (open, in_progress, resolved, closed)
 * @param {string} [priority] - Filter by priority (low, medium, high, urgent)
 * @param {string} [category] - Filter by category
 * @returns {Array} Array of support ticket objects
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const category = searchParams.get('category')

    const tickets = await supportService.list(session.user.id, {
      status,
      priority,
      category
    })

    return NextResponse.json(tickets)
  } catch (error) {
    console.error('List support tickets error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch support tickets' },
      { status: 500 }
    )
  }
}

/**
 * @tool create_support_ticket
 * @description Create a new support ticket
 * @param {string} subject - Ticket subject
 * @param {string} description - Ticket description
 * @param {string} [priority] - Ticket priority (low, medium, high, urgent)
 * @param {string} [category] - Ticket category
 * @returns {Object} Created support ticket object
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const ticket = await supportService.create(session.user.id, data)

    return NextResponse.json(ticket, { status: 201 })
  } catch (error) {
    console.error('Create support ticket error:', error)
    return NextResponse.json(
      { error: 'Failed to create support ticket' },
      { status: 500 }
    )
  }
}