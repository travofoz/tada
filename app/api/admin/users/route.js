import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { userDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import bcrypt from 'bcryptjs';

/**
 * GET /api/admin/users
 * Get all users (admin only)
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = userDb.findById(session.user.id);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const users = userDb.getAll();

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Admin users GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/admin/users
 * Create a new user (admin only)
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = userDb.findById(session.user.id);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, role = 'user', hourlyRate = 0, timezone = 'UTC' } = body;

    // Validate required fields
    if (!name?.trim() || !email?.trim()) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    // Check if email already exists
    const existingUser = userDb.findByEmail(email);
    if (existingUser) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }

    const userId = uuidv7();
    
    // Generate temporary password
    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    // Create user
    userDb.create({
      id: userId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role
    });

    // Update additional fields
    const { database } = await import('@/lib/database/db');
    database.update(
      'UPDATE users SET hourly_rate = @hourlyRate, timezone = @timezone WHERE id = @id',
      { hourlyRate, timezone, id: userId }
    );

    // Get created user (without password hash)
    const createdUser = database.selectOne(
      'SELECT id, name, email, role, hourly_rate, timezone, created_at FROM users WHERE id = @id',
      { id: userId }
    );

    return NextResponse.json({
      user: createdUser,
      tempPassword,
      message: 'User created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Admin user creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}