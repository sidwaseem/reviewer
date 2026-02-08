'use client';

import { formatDistanceToNow } from 'date-fns';
import { User, FileText, Mic } from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { JobSuggestionCard } from './JobSuggestionCard';
import { CandidateSuggestionCard } from './CandidateSuggestionCard';
import { ChatMessage as ChatMessageType, AgentType, JobSuggestion, CandidateSuggestion, AttachmentMetadata } from '@/types/chat';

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
        {/* Attachment card for user messages */}
        {isUser && (message.metadata?.attachment as AttachmentMetadata | undefined) && (() => {
          const att = message.metadata!.attachment as AttachmentMetadata;
          const sizeStr = att.fileSizeBytes < 1024 * 1024
            ? `${(att.fileSizeBytes / 1024).toFixed(1)} KB`
            : `${(att.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`;
          return (
            <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-blue-500/20 rounded-lg border border-blue-400/30 max-w-full">
              <FileText size={16} className="text-blue-300 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white truncate">{att.fileName}</p>
                <p className="text-xs text-blue-200">{sizeStr}</p>
              </div>
              {att.fileUrl && (
                <a
                  href={att.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-200 hover:text-white underline flex-shrink-0"
                >
                  Download
                </a>
              )}
            </div>
          );
        })()}

        <div
          className={`rounded-2xl px-4 py-2 ${
            isUser
              ? 'bg-blue-600 text-white rounded-tr-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-tl-sm'
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Timestamp + audio indicator */}
        <span className="text-xs text-gray-500 mt-1 flex items-center gap-1">
          {message.metadata?.input_mode === 'audio' && (
            <Mic size={10} className="text-gray-400" />
          )}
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
