'use client';

import { formatDistanceToNow } from 'date-fns';
import { User } from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { JobSuggestionCard } from './JobSuggestionCard';
import { CandidateSuggestionCard } from './CandidateSuggestionCard';
import { ChatMessage as ChatMessageType, AgentType, JobSuggestion, CandidateSuggestion } from '@/types/chat';

interface ChatMessageProps {
  message: ChatMessageType;
  agentType: AgentType;
  jobs?: JobSuggestion[];
  candidates?: CandidateSuggestion[];
}

function formatTimestamp(dateValue: string | Date | undefined | null): string {
  if (!dateValue) {
    return 'just now';
  }

  try {
    const date = new Date(dateValue);
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'just now';
    }
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return 'just now';
  }
}

export function ChatMessage({ message, agentType, jobs, candidates }: ChatMessageProps) {
  const isUser = message.role === 'USER';
  const isSystem = message.role === 'SYSTEM';

  if (isSystem) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-sm px-4 py-2 rounded-full">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}>
      {/* Avatar */}
      <div className="flex-shrink-0">
        {isUser ? (
          <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            <User size={20} className="text-gray-600 dark:text-gray-400" />
          </div>
        ) : (
          <AgentAvatar agentType={agentType} size="md" />
        )}
      </div>

      {/* Message content */}
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[80%]`}>
        <div
          className={`rounded-2xl px-4 py-2 ${
            isUser
              ? 'bg-blue-600 text-white rounded-tr-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-tl-sm'
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Timestamp */}
        <span className="text-xs text-gray-500 mt-1">
          {formatTimestamp(message.createdAt)}
        </span>

        {/* Job suggestions */}
        {!isUser && jobs && jobs.length > 0 && (
          <div className="mt-3 space-y-2 w-full">
            {jobs.slice(0, 3).map((job) => (
              <JobSuggestionCard key={job.id} job={job} />
            ))}
          </div>
        )}

        {/* Candidate suggestions */}
        {!isUser && candidates && candidates.length > 0 && (
          <div className="mt-3 space-y-2 w-full">
            {candidates.slice(0, 3).map((candidate) => (
              <CandidateSuggestionCard key={candidate.id} candidate={candidate} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
