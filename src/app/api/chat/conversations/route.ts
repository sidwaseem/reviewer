import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const agentType = searchParams.get('agentType');
    const status = searchParams.get('status');
    const limit = searchParams.get('limit') || '20';
    const offset = searchParams.get('offset') || '0';

    // Build query string
    let query = `user_id=${session.user.id}&limit=${limit}&offset=${offset}`;
    if (agentType) query += `&agent_type=${agentType}`;
    if (status) query += `&status=${status}`;

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/conversations?${query}`,
      { method: 'GET' }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to fetch conversations' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      conversations: data.conversations.map((c: any) => ({
        id: c.id,
        userId: c.user_id,
        agentType: c.agent_type,
        title: c.title,
        status: c.status,
        messageCount: c.message_count,
        lastMessageAt: c.last_message_at,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })),
      totalCount: data.total_count,
      limit: data.limit,
      offset: data.offset,
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
