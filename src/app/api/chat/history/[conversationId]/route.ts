import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { conversationId } = await params;
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') || '50';
    const offset = searchParams.get('offset') || '0';

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/history/${conversationId}?user_id=${session.user.id}&limit=${limit}&offset=${offset}`,
      { method: 'GET' }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to fetch conversation history' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      conversationId: data.conversation_id,
      agentType: data.agent_type,
      title: data.title,
      status: data.status,
      messages: data.messages.map((m: any) => ({
        id: m.id,
        conversationId: m.conversation_id,
        role: m.role,
        content: m.content,
        metadata: m.metadata,
        rating: m.rating,
        feedback: m.feedback,
        createdAt: m.created_at,
      })),
      totalCount: data.total_count,
    });
  } catch (error) {
    console.error('Error fetching conversation history:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
