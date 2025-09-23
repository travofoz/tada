import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { webhooksService } from '@/lib/services/webhooks';

/**
 * @tool getWebhooks
 * @description Get webhooks for authenticated user
 * @param {string} [type] - Filter by type (incoming, outgoing)
 * @param {boolean} [isActive] - Filter by active status
 * @returns {Object} { webhooks: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      type: searchParams.get('type'),
      isActive: searchParams.get('isActive') ? searchParams.get('isActive') === 'true' : undefined
    };

    const webhooks = await webhooksService.getUserWebhooks(session.user.id, options);
    return NextResponse.json({ webhooks, total: webhooks.length });
    
  } catch (error) {
    console.error('Get webhooks error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createWebhook
 * @description Create a new webhook
 * @param {string} name - Webhook name (required)
 * @param {string} webhook_type - Webhook type: 'incoming' or 'outgoing' (required)
 * @param {string} [url] - Webhook URL (required for outgoing webhooks)
 * @param {Array} [events] - Events to listen for (array of strings)
 * @param {Object} [config] - Webhook configuration (headers, etc.)
 * @param {boolean} [is_active] - Whether webhook is active (default: true)
 * @returns {Object} { webhook: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const webhookData = await request.json();
    const webhook = await webhooksService.createWebhook(session.user.id, webhookData);
    
    return NextResponse.json({
      webhook,
      message: 'Webhook created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create webhook error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}