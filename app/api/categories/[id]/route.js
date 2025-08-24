import { NextResponse } from 'next/server'
import { categoriesService } from '@/lib/services/categories'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool get_category
 * @description Get a specific category by ID
 * @param {string} id - Category ID
 * @returns {Object} Category object
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const category = await categoriesService.getById(session.user.id, params.id)
    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    return NextResponse.json(category)
  } catch (error) {
    console.error('Get category error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch category' },
      { status: 500 }
    )
  }
}

/**
 * @tool update_category
 * @description Update an existing category
 * @param {string} id - Category ID
 * @param {string} [name] - Updated category name
 * @param {string} [color] - Updated category color
 * @param {string} [description] - Updated category description
 * @returns {Object} Updated category object
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const category = await categoriesService.update(session.user.id, params.id, data)

    return NextResponse.json(category)
  } catch (error) {
    console.error('Update category error:', error)
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    )
  }
}

/**
 * @tool delete_category
 * @description Delete a category by ID
 * @param {string} id - Category ID
 * @returns {Object} Success confirmation
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await categoriesService.delete(session.user.id, params.id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete category error:', error)
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    )
  }
}