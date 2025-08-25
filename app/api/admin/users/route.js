import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { usersService } from '@/lib/services/users';

/**
 * @tool getAllUsers
 * @description Get all users in the system (admin only)
 * @param {number} [limit] - Max results to return
 * @param {string} [role] - Filter by user role
 * @param {string} [orderBy] - Sort by field (created_at, name, email)
 * @param {string} [direction] - Sort direction (asc, desc)
 * @returns {Object} { users: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const currentUser = await usersService.getUserById(session.user.id);
    if (!currentUser || currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null,
      role: searchParams.get('role'),
      orderBy: searchParams.get('orderBy') || 'created_at',
      direction: searchParams.get('direction') || 'desc'
    };

    const users = await usersService.getAllUsers(options);

    return NextResponse.json({ users, total: users.length });
  } catch (error) {
    console.error('Admin users GET error:', error);
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createUser
 * @description Create a new user in the system (admin only)
 * @param {string} name - User name (required)
 * @param {string} email - User email (required)
 * @param {string} [role] - User role (user, admin) - default: user
 * @param {string} [password] - User password (if not provided, temporary password generated)
 * @returns {Object} { user: Object, tempPassword?: string, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const currentUser = await usersService.getUserById(session.user.id);
    if (!currentUser || currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const userData = await request.json();
    let tempPassword = null;
    
    // Generate temporary password if none provided
    if (!userData.password) {
      tempPassword = Math.random().toString(36).slice(-8);
      userData.password = tempPassword;
    }

    const user = await usersService.createUser(userData);

    const response = {
      user,
      message: 'User created successfully'
    };

    // Include temp password if one was generated
    if (tempPassword) {
      response.tempPassword = tempPassword;
    }

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error('Admin user creation error:', error);
    
    if (error.message.includes('already exists') || error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}