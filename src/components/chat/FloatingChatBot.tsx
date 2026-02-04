'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { MessageCircle, X, Bot, Sparkles } from 'lucide-react';
import { ChatInterface } from './ChatInterface';
import { AgentAvatar } from './AgentAvatar';
import { AgentType } from '@/types/chat';

export function FloatingChatBot() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [agentType, setAgentType] = useState<AgentType>('JARVIS');
  const [showAgentPicker, setShowAgentPicker] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();

  // Don't render if not logged in
  if (!session?.user?.id) {
    return null;
  }

  const handleOpen = () => {
    if (!isOpen) {
      setShowAgentPicker(true);
    } else {
      setIsOpen(false);
      setShowAgentPicker(false);
    }
  };

  const handleSelectAgent = (agent: AgentType) => {
    setAgentType(agent);
    setConversationId(undefined); // Start fresh conversation
    setShowAgentPicker(false);
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setShowAgentPicker(false);
  };

  return (
    <>
      {/* Agent Picker Popup */}
      {showAgentPicker && !isOpen && (
        <div className="fixed bottom-24 right-4 z-50 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 w-72 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Choose AI Assistant
            </h3>
            <button
              onClick={() => setShowAgentPicker(false)}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <X size={18} className="text-gray-500" />
            </button>
          </div>

          <div className="space-y-2">
            {/* JARVIS Button */}
            <button
              onClick={() => handleSelectAgent('JARVIS')}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-transparent hover:border-blue-200 dark:hover:border-blue-800 transition-all"
            >
              <AgentAvatar agentType="JARVIS" size="md" />
              <div className="text-left">
                <div className="font-medium text-gray-900 dark:text-white">
                  JARVIS
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Career Assistant - Job search, interviews, salary
                </div>
              </div>
            </button>

            {/* Friday Button */}
            <button
              onClick={() => handleSelectAgent('FRIDAY')}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-transparent hover:border-purple-200 dark:hover:border-purple-800 transition-all"
            >
              <AgentAvatar agentType="FRIDAY" size="md" />
              <div className="text-left">
                <div className="font-medium text-gray-900 dark:text-white">
                  Friday
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Recruiter Assistant - Sourcing, outreach, screening
                </div>
              </div>
            </button>
          </div>

          {/* Features Link */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <a
              href="/features"
              className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              <Sparkles size={14} />
              <span>Explore all AI features</span>
            </a>
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 z-50 w-96 h-[500px] animate-in fade-in slide-in-from-bottom-2 duration-200">
          <ChatInterface
            agentType={agentType}
            userId={session.user.id}
            conversationId={conversationId}
            onClose={handleClose}
            onConversationCreated={setConversationId}
            isEmbedded={false}
          />
        </div>
      )}

      {/* Floating Button */}
      <button
        onClick={handleOpen}
        className={`fixed bottom-4 right-4 z-50 p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110 ${
          isOpen || showAgentPicker
            ? 'bg-gray-600 hover:bg-gray-700'
            : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
        }`}
        aria-label={isOpen ? 'Close chat' : 'Open AI assistant'}
      >
        {isOpen || showAgentPicker ? (
          <X size={24} className="text-white" />
        ) : (
          <div className="relative">
            <MessageCircle size={24} className="text-white" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
          </div>
        )}
      </button>
    </>
  );
}
