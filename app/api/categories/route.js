import { NextResponse } from 'next/server'
import { categoriesService } from '@/lib/services/categories'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool list_categories
 * @description List all categories in the current context
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Array} Array of category objects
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

    const categories = await categoriesService.list(session.user.id, {
      context,
      team_id,
      org_id
    })

    return NextResponse.json(categories)
  } catch (error) {
    console.error('List categories error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}

/**
 * @tool create_category
 * @description Create a new category
 * @param {string} name - Category name
 * @param {string} [color] - Category color (hex code)
 * @param {string} [description] - Category description
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Object} Created category object
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const category = await categoriesService.create(session.user.id, data)

    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    console.error('Create category error:', error)
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    )
  }
}