import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { organizationService } from '@/lib/services/organizations';

/**
 * @tool getOrganizations
 * @description Get organizations for current user
 * @param {string} [role] - Filter by user role (owner, admin, member)
 * @param {number} [limit] - Maximum number of organizations to return
 * @returns {Object} { organizations: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : undefined;

    const organizations = await organizationService.getUserOrganizations(session.user.id, {
      role,
      limit
    });

    return NextResponse.json({
      organizations,
      total: organizations.length
    });

  } catch (error) {
    console.error('Organizations GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createOrganization
 * @description Create new organization
 * @param {string} name - Organization name (required)
 * @param {string} [slug] - URL-friendly slug (auto-generated if not provided)
 * @param {string} [description] - Organization description
 * @param {Object} [settings] - Organization settings object
 * @returns {Object} { organization: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, slug, description, settings } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Organization name is required' }, { status: 400 });
    }

    const organization = await organizationService.createOrganization(session.user.id, {
      name,
      slug,
      description,
      settings
    });

    return NextResponse.json({
      organization,
      message: 'Organization created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Organizations POST error:', error);
    
    if (error.message.includes('slug') && error.message.includes('taken')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}