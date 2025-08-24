import { NextResponse } from 'next/server'
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import fs from 'fs'
import path from 'path'

/**
 * @tool get_ui_tools_for_route
 * @description Get UI/ARIA tools available for a specific route
 * @param {string} route - Route path (e.g., dashboard, projects)
 * @returns {Array} UI tools available on that route
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routePath = '/' + (params.route?.join('/') || '')
    
    // Load UI tools manifest
    const uiPath = path.join(process.cwd(), 'public', 'manifests', 'ui-tools.json')
    const uiManifest = JSON.parse(fs.readFileSync(uiPath, 'utf8'))

    const tools = uiManifest.tools_by_route?.[routePath] || []
    
    return NextResponse.json({
      route: routePath,
      ui_tools: tools,
      count: tools.length,
      available_actions: tools.map(t => t.action)
    })

  } catch (error) {
    console.error('UI tools error:', error)
    return NextResponse.json(
      { error: 'Failed to get UI tools for route' },
      { status: 500 }
    )
  }
}