import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { organizationService } from '@/lib/services/organizations';

/**
 * @tool getOrganizationMembers
 * @description Get organization members list
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} [role] - Filter by role (owner, admin, member)
 * @param {number} [limit] - Maximum number of members to return
 * @returns {Object} { members: Array, total: number }
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId } = params;
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : undefined;

    // Verify user has access to organization
    const hasAccess = await organizationService.hasOrganizationPermission(orgId, session.user.id);
    if (!hasAccess) {
      return NextResponse.json({ error: 'Organization not found or access denied' }, { status: 404 });
    }

    const members = await organizationService.getOrganizationMembers(orgId, {
      role,
      limit
    });

    return NextResponse.json({
      members,
      total: members.length
    });

  } catch (error) {
    console.error('Organization members GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool addOrganizationMember
 * @description Add member to organization
 * @param {string} orgId - Organization ID (from URL path)
 * @param {string} userId - User ID to add as member (required)
 * @param {string} [role] - Member role (owner, admin, member) - defaults to member
 * @returns {Object} { member: Object, message: string }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: orgId } = params;
    const { userId, role = 'member' } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const validRoles = ['owner', 'admin', 'member'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role. Must be: owner, admin, member' }, { status: 400 });
    }

    const member = await organizationService.addOrganizationMember(orgId, userId, role, {
      added_by_user_id: session.user.id
    });

    return NextResponse.json({
      member,
      message: 'Member added to organization successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Organization members POST error:', error);
    
    if (error.message.includes('Access denied') || error.message.includes('Permission')) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    
    if (error.message.includes('already a member')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}