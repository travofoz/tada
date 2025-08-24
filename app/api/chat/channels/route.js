import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { chatService } from '@/lib/services/chat';

/**
 * @tool getChatChannels
 * @description Get chat channels for team or organization
 * @param {string} [teamId] - Team ID for team chat channels
 * @param {string} [orgId] - Organization ID for org chat channels
 * @returns {Array} Chat channels
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const channels = await chatService.getChannels(session.user.id, options);

    return NextResponse.json({ 
      channels,
      total: channels.length 
    });

  } catch (error) {
    console.error('Chat channels GET error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool createChatChannel
 * @description Create a new chat channel
 * @param {string} name - Channel name (required)
 * @param {string} [description] - Channel description
 * @param {boolean} [isPrivate] - Whether channel is private
 * @param {string} [teamId] - Team ID for team channels
 * @param {string} [orgId] - Organization ID for org channels
 * @returns {Object} Created channel
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { teamId, orgId, ...channelData } = body;
    const options = { teamId, orgId };

    const channel = await chatService.createChannel(session.user.id, channelData, options);

    return NextResponse.json({
      message: 'Chat channel created successfully',
      channel
    }, { status: 201 });

  } catch (error) {
    console.error('Chat channel POST error:', error);
    
    if (error.message.includes('required')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}