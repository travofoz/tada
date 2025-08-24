import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { organizationService } from '@/lib/services/organizations';

/**
 * @tool getOrganization
 * @description Get organization by ID with membership info
 * @param {string} orgId - Organization ID (from URL path)
 * @returns {Object} { organization: Object, membership: Object, stats: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId } = params;

    // Verify user has access to organization
    const membership = await organizationService.getOrganizationMember(orgId, session.user.id);
    if (!membership) {
      return NextResponse.json({ error: 'Organization not found or access denied' }, { status: 404 });
    }

    const [organization, stats] = await Promise.all([
      organizationService.getOrganization(orgId),
      organizationService.getOrganizationStats(orgId)
    ]);

    return NextResponse.json({
      organization,
      membership,
      stats
    });

  } catch (error) {
    console.error('Organization GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateOrganization
 * @description Update organization details
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} [name] - Updated organization name
 * @param {string} [description] - Updated description
 * @param {Object} [settings] - Updated settings object
 * @param {boolean} [is_active] - Active status
 * @returns {Object} { organization: Object, message: string }
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId } = params;
    const updates = await request.json();

    const organization = await organizationService.updateOrganization(orgId, updates, session.user.id);

    return NextResponse.json({
      organization,
      message: 'Organization updated successfully'
    });

  } catch (error) {
    console.error('Organization PATCH error:', error);
    
    if (error.message.includes('Access denied') || error.message.includes('Permission')) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteOrganization
 * @description Delete organization (soft delete)
 * @param {string} orgId - Organization ID (from URL path)
 * @returns {Object} { message: string, deleted: boolean }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId } = params;

    const result = await organizationService.deleteOrganization(orgId, session.user.id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Organization DELETE error:', error);
    
    if (error.message.includes('Access denied') || error.message.includes('Permission')) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}