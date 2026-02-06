'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Minimize2, Maximize2, RefreshCw } from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { QuickActions } from './QuickActions';
import { ChatAttachment } from './ChatInput';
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
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [jobs, setJobs] = useState<JobSuggestion[]>([]);
  const [candidates, setCandidates] = useState<CandidateSuggestion[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamingConvRef = useRef<string | null>(null);
  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  // Scroll to bottom on new messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load existing conversation — skip if sendMessage just created it (streaming in progress)
  useEffect(() => {
    if (initialConversationId && initialConversationId !== streamingConvRef.current) {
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

  const consumeStream = async (
    response: Response,
    streamingMsgId: string,
    conversationId: string
  ) => {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response stream');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const payload = trimmed.slice(6);
        if (payload === '[DONE]') return;

        try {
          const event = JSON.parse(payload);

          if (event.type === 'token') {
            setIsStreaming(true);
            setIsLoading(false);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingMsgId
                  ? { ...m, content: m.content + event.content }
                  : m
              )
            );
          } else if (event.type === 'metadata') {
            if (event.suggestions) setSuggestions(event.suggestions);
          } else if (event.type === 'done') {
            if (event.message_id) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamingMsgId
                    ? { ...m, id: event.message_id }
                    : m
                )
              );
            }
            if (event.suggestions) setSuggestions(event.suggestions);
          } else if (event.type === 'error') {
            setError(event.message || 'Stream error');
          }
        } catch {
          // skip unparseable
        }
      }
    }
  };

  const sendMessage = async (message: string, attachment?: ChatAttachment) => {
    if (!message.trim() && !attachment) return;

    // If no conversation exists, create one first (no initial_message so it's instant)
    let activeConv = conversation;
    if (!activeConv) {
      try {
        setIsLoading(true);
        setError(null);

        const startRes = await fetch(
          `${AI_SERVICE_URL}/api/chat/start?user_id=${userId}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ agent_type: agentType }),
          }
        );
        if (!startRes.ok) throw new Error('Failed to start conversation');

        const startData = await startRes.json();
        const convId = startData.conversation_id || startData.conversationId;

        activeConv = {
          id: convId,
          userId,
          agentType: (startData.agent_type || startData.agentType) as AgentType,
          title: startData.title,
          status: startData.status as any,
          messageCount: 0,
          lastMessageAt: startData.created_at || startData.createdAt,
          createdAt: startData.created_at || startData.createdAt,
        };
        streamingConvRef.current = convId;
        setConversation(activeConv);
        // NOTE: onConversationCreated is deferred to AFTER streaming completes
        // Calling it here would change the parent's key prop, unmounting this component mid-stream
      } catch (err) {
        streamingConvRef.current = null;
        setError(err instanceof Error ? err.message : 'Failed to start conversation');
        setIsLoading(false);
        return;
      }
    }

    try {
      setIsLoading(true);
      setIsStreaming(false);
      setError(null);

      // Add user message immediately (show original message in UI)
      const displayMessage = message || (attachment ? `Attached: ${attachment.metadata.fileName}` : '');
      const userMessage: ChatMessageType = {
        id: `user-${Date.now()}`,
        conversationId: activeConv.id,
        role: 'USER',
        content: displayMessage,
        metadata: attachment ? { attachment: attachment.metadata } : undefined,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setSuggestions([]);

      // Build the message to send to the API (with attachment text prepended)
      let apiMessage = message;
      if (attachment) {
        const parts = [
          `[User attached: ${attachment.metadata.fileName}]`,
          '=== ATTACHED DOCUMENT ===',
          attachment.extractedText,
          '=== END DOCUMENT ===',
        ];
        if (message) {
          parts.push(`User's message: ${message}`);
        }
        apiMessage = parts.join('\n');
      }

      // Placeholder for streamed assistant response
      const streamingMsgId = `assistant-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: streamingMsgId,
          conversationId: activeConv!.id,
          role: 'ASSISTANT' as const,
          content: '',
          createdAt: new Date().toISOString(),
        },
      ]);

      const response = await fetch(
        `${AI_SERVICE_URL}/api/chat/message/stream?user_id=${userId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversation_id: activeConv.id,
            message: apiMessage,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to send message');

      await consumeStream(response, streamingMsgId, activeConv.id);

      setJobs([]);
      setCandidates([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
      setMessages((prev) => prev.slice(0, -2));
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      // Notify parent AFTER streaming completes so it doesn't remount us mid-stream
      if (streamingConvRef.current) {
        onConversationCreated?.(streamingConvRef.current);
      }
      // Don't reset streamingConvRef — the useEffect guard needs it to skip
      // loadConversation when the parent passes back the new conversationId prop.
      // It resets naturally on component remount (explicit navigation).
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

            {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'USER' && (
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
        isLoading={isLoading || isStreaming}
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
