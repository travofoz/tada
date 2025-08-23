import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { database } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const webhooks = database.select(`
      SELECT 
        w.*,
        (SELECT COUNT(*) FROM webhook_logs wl WHERE wl.webhook_id = w.id AND wl.status = 'success') as success_count,
        (SELECT COUNT(*) FROM webhook_logs wl WHERE wl.webhook_id = w.id AND wl.status = 'failed') as failure_count,
        (SELECT AVG(wl.response_time) FROM webhook_logs wl WHERE wl.webhook_id = w.id AND wl.status = 'success') as avg_response_time
      FROM webhooks w 
      WHERE w.user_id = ? 
      ORDER BY w.created_at DESC
    `, [session.user.id]);

    return NextResponse.json({ webhooks });
  } catch (error) {
    console.error('Get webhooks error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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
      method = 'POST', 
      headers = {}, 
      body: webhookBody = {}, 
      events = [], 
      active = true,
      retry_count = 3,
      timeout = 30
    } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    if (!url?.trim()) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    if (!events.length) {
      return NextResponse.json({ error: 'At least one event is required' }, { status: 400 });
    }

    const webhookId = uuidv7();

    database.insert(`
      INSERT INTO webhooks (
        id, user_id, name, url, method, headers, body, 
        events, active, retry_count, timeout_seconds
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      webhookId,
      session.user.id,
      name.trim(),
      url.trim(),
      method,
      JSON.stringify(headers),
      JSON.stringify(webhookBody),
      JSON.stringify(events),
      active ? 1 : 0,
      retry_count,
      timeout
    ]);

    const webhook = database.selectOne('SELECT * FROM webhooks WHERE id = ?', [webhookId]);
    
    return NextResponse.json({ 
      webhook,
      message: 'Webhook created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}