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

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/start?user_id=${session.user.id}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_type: body.agentType || 'JARVIS',
          initial_message: body.initialMessage,
          title: body.title,
          context: body.context,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to start conversation' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      conversationId: data.conversation_id,
      agentType: data.agent_type,
      title: data.title,
      status: data.status,
      initialResponse: data.initial_response,
      suggestions: data.suggestions,
      createdAt: data.created_at,
    });
  } catch (error) {
    console.error('Error starting conversation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
