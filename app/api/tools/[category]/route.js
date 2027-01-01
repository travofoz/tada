import { NextResponse } from 'next/server'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import fs from 'fs'
import path from 'path'
import toolSchema from '@/lib/tool-schema'

const { normalizeTools } = toolSchema

/**
 * @tool get_tools_for_category
 * @description Get all tools for a specific category
 * @param {string} category - Tool category name
 * @returns {Array} Tools in the category
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { category } = await params
    
    // Load AI tool registry - ensure correct path
    const registryPath = path.join(process.cwd(), 'public', 'manifests', 'ai-tool-registry.json')
    console.log('Looking for registry at:', registryPath)
    console.log('File exists:', fs.existsSync(registryPath))

    if (!fs.existsSync(registryPath)) {
      throw new Error(`Registry file not found at ${registryPath}`)
    }

    const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))

    // Normalize at the boundary so even an older/stale manifest can never send
    // invalid JSON Schema types (e.g. `string[]`) to the AI worker.
    const tools = normalizeTools(registry.categories[category] || [])
    
    return NextResponse.json({
      category,
      tools,
      count: tools.length
    })

  } catch (error) {
    console.error('Category tools error:', error)
    return NextResponse.json(
      { error: 'Failed to get category tools' },
      { status: 500 }
    )
  }
}