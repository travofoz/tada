import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { swotService } from '@/lib/services/swot';

/**
 * @tool getSwotAnalysis
 * @description Get SWOT analysis items for a project or task
 * @param {string} [resourceType] - Type: project or task
 * @param {string} [resourceId] - ID of the resource
 * @param {string} [category] - SWOT category: strength, weakness, opportunity, threat
 * @param {string} [teamId] - Team ID for team context
 * @param {string} [orgId] - Organization ID for org context
 * @returns {Array} SWOT analysis items
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      resourceType: searchParams.get('resourceType'),
      resourceId: searchParams.get('resourceId'),
      category: searchParams.get('category'),
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const swotItems = await swotService.getSwotAnalysis(session.user.id, options);
    
    // Get summary if resourceType and resourceId provided
    let summary = null;
    if (options.resourceType && options.resourceId) {
      summary = await swotService.getSwotSummary(
        session.user.id, 
        options.resourceType, 
        options.resourceId, 
        { teamId: options.teamId, orgId: options.orgId }
      );
    }

    return NextResponse.json({ 
      swotItems, 
      summary,
      total: swotItems.length 
    });

  } catch (error) {
    console.error('SWOT GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createSwotAnalysis
 * @description Create SWOT analysis for projects and tasks - 4-square strategic planning
 * @param {string} resourceType - Type: project or task (required)
 * @param {string} resourceId - ID of the resource (required) 
 * @param {string} category - SWOT category: strength, weakness, opportunity, threat (required)
 * @param {string} title - SWOT item title (required)
 * @param {string} description - SWOT item description (required)
 * @param {string} [details] - Additional details/context
 * @param {string} [impactLevel] - Impact level: low, medium, high
 * @param {string} [teamId] - Team ID for team projects
 * @param {string} [orgId] - Organization ID for org projects
 * @param {Object} [swotData] - Bulk SWOT data from AI analysis
 * @returns {Object} Created SWOT item(s)
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { teamId, orgId, swotData, ...swotItemData } = body;
    const options = { teamId, orgId };

    // Handle bulk creation from AI analysis
    if (swotData) {
      const { resourceType, resourceId, source = 'ai-estimation' } = body;
      
      if (!resourceType || !resourceId) {
        return NextResponse.json({ 
          error: 'Resource type and resource ID are required for bulk SWOT creation' 
        }, { status: 400 });
      }

      const results = await swotService.bulkCreateFromAI(
        session.user.id, 
        resourceType, 
        resourceId, 
        swotData, 
        { ...options, source }
      );

      return NextResponse.json({
        message: 'SWOT analysis created successfully',
        swotItems: results,
        total: results.length
      }, { status: 201 });
    }

    // Handle single SWOT item creation
    const swotItem = await swotService.createSwotItem(session.user.id, swotItemData, options);

    return NextResponse.json({
      message: 'SWOT item created successfully',
      swotItem
    }, { status: 201 });

  } catch (error) {
    console.error('SWOT POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('must be')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateSwotItem
 * @description Update a SWOT analysis item
 * @param {string} swotId - SWOT item ID (required)
 * @param {string} [title] - Updated title
 * @param {string} [description] - Updated description
 * @param {string} [details] - Updated details
 * @param {string} [impactLevel] - Updated impact level
 * @param {string} [status] - Updated status
 * @param {string} [teamId] - Team ID for team context
 * @param {string} [orgId] - Organization ID for org context
 * @returns {Object} Update result
 */
export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { swotId, teamId, orgId, ...updates } = body;
    
    if (!swotId) {
      return NextResponse.json({ error: 'SWOT ID is required' }, { status: 400 });
    }

    const result = await swotService.updateSwotItem(session.user.id, swotId, updates, { teamId, orgId });

    return NextResponse.json({
      message: 'SWOT item updated successfully',
      result
    });

  } catch (error) {
    console.error('SWOT PUT error:', error);
    
    if (error.message.includes('No valid fields')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteSwotItem
 * @description Delete a SWOT analysis item
 * @param {string} swotId - SWOT item ID (required)
 * @param {string} [teamId] - Team ID for team context
 * @param {string} [orgId] - Organization ID for org context
 * @returns {Object} Delete result
 */
export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const swotId = searchParams.get('swotId');
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    
    if (!swotId) {
      return NextResponse.json({ error: 'SWOT ID is required' }, { status: 400 });
    }

    const result = await swotService.deleteSwotItem(session.user.id, swotId, { teamId, orgId });

    return NextResponse.json({
      message: 'SWOT item deleted successfully',
      result
    });

  } catch (error) {
    console.error('SWOT DELETE error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}