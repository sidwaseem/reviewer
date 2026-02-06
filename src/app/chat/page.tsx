'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { ChatInterface, ChatSidebar } from '@/components/chat';
import { AgentType, Conversation } from '@/types/chat';

export default function ChatPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>();
  const [activeAgentType, setActiveAgentType] = useState<AgentType>('JARVIS');
  const [chatInstanceKey, setChatInstanceKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login?callbackUrl=/chat');
    }
  }, [status, router]);

  // Load conversations
  useEffect(() => {
    if (session?.user?.id) {
      loadConversations();
    }
  }, [session?.user?.id]);

  const loadConversations = async () => {
    if (!session?.user?.id) return;

    try {
      setIsLoading(true);
      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/conversations?user_id=${session.user.id}&limit=50`
      );

      if (!response.ok) throw new Error('Failed to load conversations');

      const data = await response.json();
      setConversations(
        data.conversations.map((c: any) => ({
          id: c.id,
          userId: c.user_id,
          agentType: c.agent_type as AgentType,
          title: c.title,
          status: c.status,
          messageCount: c.message_count,
          lastMessageAt: c.last_message_at,
          createdAt: c.created_at,
          updatedAt: c.updated_at,
        }))
      );
    } catch (err) {
      console.error('Error loading conversations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectConversation = (conversationId: string) => {
    const conversation = conversations.find((c) => c.id === conversationId);
    if (conversation) {
      setActiveConversationId(conversationId);
      setActiveAgentType(conversation.agentType);
      setChatInstanceKey((prev) => prev + 1); // Force new ChatInterface instance
    }
  };

  const handleNewChat = (agentType: AgentType) => {
    setActiveConversationId(undefined);
    setActiveAgentType(agentType);
    setChatInstanceKey((prev) => prev + 1); // Force new ChatInterface instance
  };

  const handleConversationCreated = (conversationId: string) => {
    setActiveConversationId(conversationId);
    loadConversations(); // Refresh sidebar list
    // Do NOT change chatInstanceKey — keeps the same ChatInterface alive so streaming isn't killed
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (!session?.user?.id) return;

    try {
      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/${conversationId}?user_id=${session.user.id}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(undefined);
        }
      }
    } catch (err) {
      console.error('Error deleting conversation:', err);
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-950">
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 fixed lg:relative z-40 h-full transition-transform duration-300`}
      >
        <ChatSidebar
          conversations={conversations}
          activeId={activeConversationId}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onDelete={handleDeleteConversation}
          isLoading={isLoading}
        />
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                AI Career Assistants
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Chat with JARVIS for job search or Friday for recruiting
              </p>
            </div>

            {/* Agent Toggle */}
            <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => handleNewChat('JARVIS')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeAgentType === 'JARVIS' && !activeConversationId
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                JARVIS (Job Seeker)
              </button>
              <button
                onClick={() => handleNewChat('FRIDAY')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeAgentType === 'FRIDAY' && !activeConversationId
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                Friday (Recruiter)
              </button>
            </div>
          </div>
        </header>

        {/* Chat Interface */}
        <div className="flex-1 overflow-hidden">
          <ChatInterface
            key={chatInstanceKey}
            agentType={activeAgentType}
            userId={session.user.id}
            conversationId={activeConversationId}
            onConversationCreated={handleConversationCreated}
            isEmbedded={true}
          />
        </div>
      </div>
    </div>
  );
}
