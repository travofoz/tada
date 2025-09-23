import { NextResponse } from 'next/server'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import fs from 'fs'
import path from 'path'

/**
 * @tool get_available_tool_categories
 * @description Get list of available tool categories
 * @returns {Array} List of tool categories
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Load AI tool registry - ensure correct path
    const registryPath = path.join(process.cwd(), 'public', 'manifests', 'ai-tool-registry.json')
    console.log('Looking for registry at:', registryPath)
    console.log('File exists:', fs.existsSync(registryPath))

    if (!fs.existsSync(registryPath)) {
      throw new Error(`Registry file not found at ${registryPath}`)
    }

    const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))

    return NextResponse.json({
      categories: Object.keys(registry.categories),
      routes: registry.routes?.slice(0, 10).map(r => r.path) || [],
      dynamic_routes: registry.routes?.filter(r => r.dynamic).map(r => ({
        path: r.path,
        params: r.params,
        example: r.path.replace(/\[(\w+)\]/g, '{$1}')
      })) || [],
      total_tools: Object.values(registry.categories).flat().length
    })

  } catch (error) {
    console.error('Tool categories error:', error)
    return NextResponse.json(
      { error: 'Failed to get tool categories' },
      { status: 500 }
    )
  }
}