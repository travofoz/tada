import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { usersService } from '@/lib/services/users';

/**
 * @tool updateUserAdmin
 * @description Update a user (admin only)
 * @param {string} id - User ID to update
 * @param {string} [name] - Updated name
 * @param {string} [email] - Updated email
 * @param {string} [role] - Updated role (user, admin)
 * @param {number} [hourlyRate] - Updated hourly rate
 * @param {string} [timezone] - Updated timezone
 * @returns {Object} { user: Object, message: string }
 */
export async function PUT(request, { params }) {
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

    const { id } = params;
    const body = await request.json();
    
    const { name, email, role, hourlyRate, timezone } = body;
    
    // Build updates object with only provided fields
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email; 
    if (role !== undefined) updates.role = role;
    if (hourlyRate !== undefined) updates.hourlyRate = hourlyRate;
    if (timezone !== undefined) updates.timezone = timezone;
    
    // Use usersService to update with validation and conflict checking
    const updatedUser = await usersService.updateUserAdmin(session.user.id, id, updates);

    return NextResponse.json({
      user: updatedUser,
      message: 'User updated successfully'
    });

  } catch (error) {
    console.error('Admin user update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteUserAdmin
 * @description Delete a user (admin only)
 * @param {string} id - User ID to delete
 * @returns {Object} { message: string }
 */
export async function DELETE(request, { params }) {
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

    const { id } = params;

    // Prevent self-deletion
    if (id === session.user.id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    // Use usersService to delete user with proper validation
    const result = await usersService.deleteUser(id);
    
    if (!result.deleted) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Admin user delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}