import { NextResponse } from 'next/server'
import { notesService } from '@/lib/services/notes'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

/**
 * @tool list_notes
 * @description List notes/updates for a specific resource
 * @param {string} resource_type - Resource type (project, task)
 * @param {string} resource_id - Resource ID
 * @param {string} [note_type] - Filter by note type (update, change, etc)
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Array} Array of note objects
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
    const note_type = searchParams.get('note_type')
    const context = searchParams.get('context') || 'user'
    const team_id = searchParams.get('team_id')
    const org_id = searchParams.get('org_id')

    if (!resource_type || !resource_id) {
      return NextResponse.json(
        { error: 'resource_type and resource_id are required' },
        { status: 400 }
      )
    }

    const notes = await notesService.list(session.user.id, {
      resource_type,
      resource_id,
      note_type,
      context,
      team_id,
      org_id
    })

    return NextResponse.json(notes)
  } catch (error) {
    console.error('List notes error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notes' },
      { status: 500 }
    )
  }
}

/**
 * @tool create_note
 * @description Create a new note/update for a resource
 * @param {string} resource_type - Resource type (project, task)
 * @param {string} resource_id - Resource ID
 * @param {string} content - Note content
 * @param {string} [note_type] - Note type (update, change, etc)
 * @param {Object} [metadata] - Optional metadata (old_value, new_value for changes)
 * @param {string} [context] - Context (user, team, org)
 * @param {string} [team_id] - Team ID for team context
 * @param {string} [org_id] - Organization ID for org context
 * @returns {Object} Created note object
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const note = await notesService.create(session.user.id, data)

    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error('Create note error:', error)
    return NextResponse.json(
      { error: 'Failed to create note' },
      { status: 500 }
    )
  }
}