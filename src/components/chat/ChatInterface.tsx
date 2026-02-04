'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Minimize2, Maximize2, RefreshCw } from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { QuickActions } from './QuickActions';
import {
  AgentType,
  ChatMessage as ChatMessageType,
  Conversation,
  JobSuggestion,
  CandidateSuggestion,
  StartConversationResponse,
  SendMessageResponse,
} from '@/types/chat';

interface ChatInterfaceProps {
  agentType: AgentType;
  userId: string;
  conversationId?: string;
  onClose?: () => void;
  onConversationCreated?: (conversationId: string) => void;
  isEmbedded?: boolean;
}

export function ChatInterface({
  agentType,
  userId,
  conversationId: initialConversationId,
  onClose,
  onConversationCreated,
  isEmbedded = false,
}: ChatInterfaceProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [jobs, setJobs] = useState<JobSuggestion[]>([]);
  const [candidates, setCandidates] = useState<CandidateSuggestion[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  // Scroll to bottom on new messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load existing conversation or start new one
  useEffect(() => {
    if (initialConversationId) {
      loadConversation(initialConversationId);
    }
  }, [initialConversationId]);

  const loadConversation = async (convId: string) => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/history/${convId}?user_id=${userId}`
      );
      if (!response.ok) throw new Error('Failed to load conversation');

      const data = await response.json();
      // Map snake_case API response to camelCase
      const conversationIdVal = data.conversation_id || data.conversationId || convId;
      const agentTypeVal = data.agent_type || data.agentType;
      const totalCount = data.total_count || data.totalCount || 0;
      const lastMsg = data.messages[data.messages.length - 1];
      const firstMsg = data.messages[0];

      setConversation({
        id: conversationIdVal,
        userId,
        agentType: agentTypeVal,
        title: data.title,
        status: data.status,
        messageCount: totalCount,
        lastMessageAt: lastMsg?.created_at || lastMsg?.createdAt,
        createdAt: firstMsg?.created_at || firstMsg?.createdAt || new Date().toISOString(),
      });
      setMessages(data.messages.map((m: any) => ({
        id: m.id,
        conversationId: m.conversation_id || m.conversationId,
        role: m.role,
        content: m.content,
        metadata: m.metadata,
        rating: m.rating,
        feedback: m.feedback,
        createdAt: m.created_at || m.createdAt,
      })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const startConversation = async (initialMessage?: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/start?user_id=${userId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agent_type: agentType,
            initial_message: initialMessage,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to start conversation');

      const data = await response.json();

      // Map snake_case API response to camelCase
      const conversationId = data.conversation_id || data.conversationId;
      const agentTypeValue = data.agent_type || data.agentType;
      const createdAtValue = data.created_at || data.createdAt;
      const initialResponseValue = data.initial_response || data.initialResponse;

      setConversation({
        id: conversationId,
        userId,
        agentType: agentTypeValue as AgentType,
        title: data.title,
        status: data.status as any,
        messageCount: initialMessage ? 2 : 1,
        lastMessageAt: createdAtValue,
        createdAt: createdAtValue,
      });

      // Add messages
      const newMessages: ChatMessageType[] = [];

      if (initialMessage) {
        newMessages.push({
          id: `user-${Date.now()}`,
          conversationId: conversationId,
          role: 'USER',
          content: initialMessage,
          createdAt: createdAtValue,
        });
      }

      if (initialResponseValue) {
        newMessages.push({
          id: `assistant-${Date.now()}`,
          conversationId: conversationId,
          role: 'ASSISTANT',
          content: initialResponseValue,
          createdAt: createdAtValue,
        });
      }

      setMessages(newMessages);
      setSuggestions(data.suggestions || []);

      onConversationCreated?.(conversationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async (message: string) => {
    if (!message.trim()) return;

    // If no conversation, start one with this message
    if (!conversation) {
      await startConversation(message);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Optimistically add user message
      const userMessage: ChatMessageType = {
        id: `user-${Date.now()}`,
        conversationId: conversation.id,
        role: 'USER',
        content: message,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setSuggestions([]);

      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/message?user_id=${userId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversation_id: conversation.id,
            message,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to send message');

      const data = await response.json();

      // Map snake_case API response to camelCase
      const messageId = data.message_id || data.messageId;
      const conversationIdVal = data.conversation_id || data.conversationId;
      const createdAtVal = data.created_at || data.createdAt;

      // Add assistant response
      const assistantMessage: ChatMessageType = {
        id: messageId,
        conversationId: conversationIdVal,
        role: 'ASSISTANT',
        content: data.response,
        metadata: data.metadata,
        createdAt: createdAtVal,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      // Update suggestions and data - map snake_case to camelCase for jobs and candidates
      setSuggestions(data.suggestions || []);
      const mappedJobs = (data.jobs || []).map((j: any) => ({
        id: j.id,
        title: j.title,
        company: j.company,
        location: j.location,
        salaryRange: j.salary_range || j.salaryRange,
        isRemote: j.is_remote ?? j.isRemote ?? false,
        matchScore: j.match_score || j.matchScore,
        matchReasons: j.match_reasons || j.matchReasons,
      }));
      const mappedCandidates = (data.candidates || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        title: c.title,
        skills: c.skills,
        experienceYears: c.experience_years || c.experienceYears,
        matchScore: c.match_score || c.matchScore,
        matchReasons: c.match_reasons || c.matchReasons,
      }));
      setJobs(mappedJobs);
      setCandidates(mappedCandidates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
      // Remove optimistic message on error
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (prompt: string) => {
    sendMessage(prompt);
  };

  // Show quick actions if no messages yet
  const showQuickActions = !conversation && messages.length === 0;

  if (isMinimized) {
    return (
      <div
        className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 rounded-full shadow-lg p-4 cursor-pointer hover:shadow-xl transition-shadow"
        onClick={() => setIsMinimized(false)}
      >
        <AgentAvatar agentType={agentType} size="lg" />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col bg-white dark:bg-gray-900 ${
        isEmbedded
          ? 'h-full rounded-lg border border-gray-200 dark:border-gray-700'
          : 'fixed bottom-4 right-4 w-96 h-[600px] rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 ${
          agentType === 'JARVIS'
            ? 'bg-blue-50 dark:bg-blue-900/20'
            : 'bg-purple-50 dark:bg-purple-900/20'
        } rounded-t-2xl`}
      >
        <div className="flex items-center gap-3">
          <AgentAvatar agentType={agentType} size="md" />
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              {agentType === 'JARVIS' ? 'JARVIS' : 'Friday'}
            </h3>
            <p className="text-xs text-gray-500">
              {agentType === 'JARVIS' ? 'Career Assistant' : 'Recruiter Assistant'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {!isEmbedded && (
            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <Minimize2 size={18} className="text-gray-500" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <X size={18} className="text-gray-500" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg mb-4 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
              <X size={16} />
            </button>
          </div>
        )}

        {showQuickActions ? (
          <div>
            <div className="text-center py-8">
              <AgentAvatar agentType={agentType} size="lg" />
              <h4 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
                Hi! I'm {agentType === 'JARVIS' ? 'JARVIS' : 'Friday'}
              </h4>
              <p className="text-gray-500 text-sm mt-1">
                {agentType === 'JARVIS'
                  ? "I'm here to help you with your job search and career"
                  : "I'm here to help you find and connect with great candidates"}
              </p>
            </div>
            <QuickActions
              agentType={agentType}
              onSelect={handleQuickAction}
              disabled={isLoading}
            />
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <ChatMessage
                key={message.id || index}
                message={message}
                agentType={agentType}
                jobs={message.role === 'ASSISTANT' && index === messages.length - 1 ? jobs : undefined}
                candidates={message.role === 'ASSISTANT' && index === messages.length - 1 ? candidates : undefined}
              />
            ))}

            {isLoading && (
              <div className="flex gap-3 mb-4">
                <AgentAvatar agentType={agentType} size="md" />
                <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <ChatInput
        onSend={sendMessage}
        isLoading={isLoading}
        suggestions={suggestions}
        placeholder={
          agentType === 'JARVIS'
            ? 'Ask about jobs, careers, interviews...'
            : 'Ask about candidates, outreach, hiring...'
        }
      />
    </div>
  );
}
