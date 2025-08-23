import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import crypto from 'crypto';

/**
 * GET /api/webhooks
 * Get webhooks for user/team
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    let query = 'SELECT * FROM webhooks WHERE owner_user_id = @userId';
    const params = { userId: session.user.id };

    if (teamId) {
      query += ' AND team_id = @teamId';
      params.teamId = teamId;
    }

    query += ' ORDER BY created_at DESC';
    const webhooks = database.select(query, params);

    // Parse JSON fields
    webhooks.forEach(webhook => {
      webhook.events = JSON.parse(webhook.events || '[]');
      webhook.filters = JSON.parse(webhook.filters || '{}');
    });

    return NextResponse.json({ webhooks });
  } catch (error) {
    console.error('Webhooks GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/webhooks
 * Create a new webhook
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      url,
      events = [],
      filters = {},
      teamId,
      generateSecret = true
    } = body;

    // Validate required fields
    if (!name?.trim() || !url?.trim()) {
      return NextResponse.json({ error: 'Name and URL are required' }, { status: 400 });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
    }

    const webhookId = uuidv7();
    const secret = generateSecret ? crypto.randomBytes(32).toString('hex') : null;

    // Create webhook
    database.insert(
      `INSERT INTO webhooks (id, owner_user_id, team_id, name, url, secret, events, filters, status)
       VALUES (@id, @ownerUserId, @teamId, @name, @url, @secret, @events, @filters, @status)`,
      {
        id: webhookId,
        ownerUserId: session.user.id,
        teamId: teamId || null,
        name: name.trim(),
        url: url.trim(),
        secret,
        events: JSON.stringify(events),
        filters: JSON.stringify(filters),
        status: 'active'
      }
    );

    // Get created webhook
    const webhook = database.selectOne(
      'SELECT * FROM webhooks WHERE id = @id',
      { id: webhookId }
    );

    // Parse JSON fields
    webhook.events = JSON.parse(webhook.events);
    webhook.filters = JSON.parse(webhook.filters);

    return NextResponse.json({
      webhook,
      message: 'Webhook created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Webhooks POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}