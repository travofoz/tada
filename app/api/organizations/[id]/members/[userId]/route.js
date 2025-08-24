import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { organizationService } from '@/lib/services/organizations';

/**
 * @tool getOrganizationMember
 * @description Get specific organization member details
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} userId - User ID (from URL path)
 * @returns {Object} { member: Object }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId, userId } = params;

    // Verify user has access to organization
    const hasAccess = await organizationService.hasOrganizationPermission(orgId, session.user.id);
    if (!hasAccess) {
      return NextResponse.json({ error: 'Organization not found or access denied' }, { status: 404 });
    }

    const member = await organizationService.getOrganizationMember(orgId, userId);
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json({ member });

  } catch (error) {
    console.error('Organization member GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool updateOrganizationMember
 * @description Update organization member role or permissions
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} userId - User ID (from URL path)
 * @param {string} [role] - Updated role (owner, admin, member)
 * @param {Object} [permissions] - Updated permissions object
 * @returns {Object} { member: Object, message: string }
 */
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId, userId } = params;
    const updates = await request.json();

    if (updates.role) {
      const validRoles = ['owner', 'admin', 'member'];
      if (!validRoles.includes(updates.role)) {
        return NextResponse.json({ error: 'Invalid role. Must be: owner, admin, member' }, { status: 400 });
      }
    }

    const member = await organizationService.updateOrganizationMember(orgId, userId, updates, session.user.id);

    return NextResponse.json({
      member,
      message: 'Organization member updated successfully'
    });

  } catch (error) {
    console.error('Organization member PATCH error:', error);
    
    if (error.message.includes('Access denied') || error.message.includes('Permission')) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    if (error.message.includes('only organization owner')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool removeOrganizationMember
 * @description Remove member from organization
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} userId - User ID (from URL path)
 * @returns {Object} { message: string, removed: boolean }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId, userId } = params;

    const result = await organizationService.removeOrganizationMember(orgId, userId, session.user.id);

    return NextResponse.json({
      message: 'Member removed from organization successfully',
      removed: result.removed
    });

  } catch (error) {
    console.error('Organization member DELETE error:', error);
    
    if (error.message.includes('Access denied') || error.message.includes('Permission')) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    if (error.message.includes('last organization owner') || error.message.includes('cannot remove')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}