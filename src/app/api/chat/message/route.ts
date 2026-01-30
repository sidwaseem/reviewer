import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (!body.conversationId || !body.message) {
      return NextResponse.json(
        { error: 'conversationId and message are required' },
        { status: 400 }
      );
    }

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/message?user_id=${session.user.id}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: body.conversationId,
          message: body.message,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to send message' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      messageId: data.message_id,
      conversationId: data.conversation_id,
      response: data.response,
      suggestions: data.suggestions,
      jobs: data.jobs,
      candidates: data.candidates,
      metadata: data.metadata,
      createdAt: data.created_at,
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
