'use client';

import { useState } from 'react';
import { Plus, MessageSquare, User, Briefcase, MoreVertical, Trash2, Archive, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Conversation, AgentType } from '@/types/chat';
import { AgentAvatar } from './AgentAvatar';

function safeFormatTime(dateValue: string | Date | undefined | null): string | null {
  if (!dateValue) return null;
  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return null;
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return null;
  }
}

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId?: string;
  onSelect: (conversationId: string) => void;
  onNewChat: (agentType: AgentType) => void;
  onDelete?: (conversationId: string) => void;
  onArchive?: (conversationId: string) => void;
  onDeleteAll?: (agentType?: AgentType) => Promise<void>;
  isLoading?: boolean;
  isDeletingAll?: boolean;
}

export function ChatSidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
  onArchive,
  onDeleteAll,
  isLoading = false,
  isDeletingAll = false,
}: ChatSidebarProps) {
  const [filterAgent, setFilterAgent] = useState<AgentType | 'ALL'>('ALL');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);

  const handleDeleteAll = async () => {
    if (onDeleteAll) {
      await onDeleteAll(filterAgent === 'ALL' ? undefined : filterAgent);
      setShowDeleteAllConfirm(false);
    }
  };

  const filteredConversations = conversations.filter(
    (c) => filterAgent === 'ALL' || c.agentType === filterAgent
  );

  return (
    <div className="w-72 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
          Conversations
        </h2>

        {/* New Chat Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => onNewChat('JARVIS')}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
          >
            <Plus size={16} />
            Chat with JARVIS
          </button>
          <button
            onClick={() => onNewChat('FRIDAY')}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition-colors"
          >
            <Plus size={16} />
            Chat with Friday
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 p-2 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setFilterAgent('ALL')}
          className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${
            filterAgent === 'ALL'
              ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilterAgent('JARVIS')}
          className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${
            filterAgent === 'JARVIS'
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <User size={12} className="inline mr-1" />
          JARVIS
        </button>
        <button
          onClick={() => setFilterAgent('FRIDAY')}
          className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${
            filterAgent === 'FRIDAY'
              ? 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <Briefcase size={12} className="inline mr-1" />
          Friday
        </button>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-gray-500">Loading...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <MessageSquare size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs mt-1">Start a new chat above</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredConversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`group relative rounded-lg transition-colors ${
                  activeId === conversation.id
                    ? 'bg-blue-100 dark:bg-blue-900/50'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <button
                  onClick={() => onSelect(conversation.id)}
                  className="w-full text-left p-3"
                >
                  <div className="flex items-start gap-3">
                    <AgentAvatar agentType={conversation.agentType} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {conversation.title || `Chat with ${conversation.agentType === 'JARVIS' ? 'JARVIS' : 'Friday'}`}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {conversation.messageCount} messages
                        {safeFormatTime(conversation.lastMessageAt) && (
                          <> · {safeFormatTime(conversation.lastMessageAt)}</>
                        )}
                      </p>
                    </div>
                  </div>
                </button>

                {/* Context Menu */}
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(menuOpen === conversation.id ? null : conversation.id);
                    }}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                  >
                    <MoreVertical size={14} className="text-gray-500" />
                  </button>

                  {menuOpen === conversation.id && (
                    <div className="absolute right-0 mt-1 w-32 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10">
                      {onArchive && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onArchive(conversation.id);
                            setMenuOpen(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <Archive size={14} />
                          Archive
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(conversation.id);
                            setMenuOpen(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 text-xs text-center text-gray-500">
        <p>JARVIS helps job seekers</p>
        <p>Friday helps recruiters</p>
      </div>
    </div>
  );
}
