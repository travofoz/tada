import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { userDb, database } from '@/lib/database/db';

/**
 * PUT /api/admin/users/[id]
 * Update a user (admin only)
 */
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const currentUser = userDb.findById(session.user.id);
    if (!currentUser || currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { id } = params;
    const body = await request.json();

    // Check if target user exists
    const existingUser = userDb.findById(id);
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { name, email, role, hourlyRate, timezone } = body;

    // Build update query dynamically
    const updates = [];
    const updateParams = { id };

    if (name !== undefined) {
      updates.push('name = @name');
      updateParams.name = name.trim();
    }
    if (email !== undefined) {
      // Check if email is taken by another user
      const emailUser = userDb.findByEmail(email);
      if (emailUser && emailUser.id !== id) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
      }
      updates.push('email = @email');
      updateParams.email = email.toLowerCase().trim();
    }
    if (role !== undefined) {
      updates.push('role = @role');
      updateParams.role = role;
    }
    if (hourlyRate !== undefined) {
      updates.push('hourly_rate = @hourlyRate');
      updateParams.hourlyRate = hourlyRate;
    }
    if (timezone !== undefined) {
      updates.push('timezone = @timezone');
      updateParams.timezone = timezone;
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');

    const query = `UPDATE users SET ${updates.join(', ')} WHERE id = @id`;
    database.update(query, updateParams);

    // Get updated user (without password hash)
    const updatedUser = database.selectOne(
      'SELECT id, name, email, role, hourly_rate, timezone, created_at, updated_at FROM users WHERE id = @id',
      { id }
    );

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
 * DELETE /api/admin/users/[id]
 * Delete a user (admin only)
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const currentUser = userDb.findById(session.user.id);
    if (!currentUser || currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { id } = params;

    // Prevent self-deletion
    if (id === session.user.id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    // Check if target user exists
    const existingUser = userDb.findById(id);
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Delete user (cascading will handle dependencies)
    database.delete('DELETE FROM users WHERE id = @id', { id });

    return NextResponse.json({
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Admin user delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}