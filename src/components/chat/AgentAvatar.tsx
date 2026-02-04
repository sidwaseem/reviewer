'use client';

import { User, Briefcase } from 'lucide-react';
import { AgentType } from '@/types/chat';

interface AgentAvatarProps {
  agentType: AgentType;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
};

export function AgentAvatar({ agentType, size = 'md', showName = false }: AgentAvatarProps) {
  const isJARVIS = agentType === 'JARVIS';

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center ${
          isJARVIS
            ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
            : 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300'
        }`}
      >
        {isJARVIS ? (
          <User size={iconSizes[size]} />
        ) : (
          <Briefcase size={iconSizes[size]} />
        )}
      </div>
      {showName && (
        <span className={`font-medium ${isJARVIS ? 'text-blue-600' : 'text-purple-600'}`}>
          {isJARVIS ? 'JARVIS' : 'Friday'}
        </span>
      )}
    </div>
  );
}
