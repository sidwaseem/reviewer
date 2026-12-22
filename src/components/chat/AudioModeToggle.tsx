'use client';

import { Keyboard, Phone } from 'lucide-react';
import { ChatMode } from '@/types/chat';

interface AudioModeToggleProps {
  mode: ChatMode;
  onToggle: (mode: ChatMode) => void;
  disabled?: boolean;
}

export function AudioModeToggle({ mode, onToggle, disabled = false }: AudioModeToggleProps) {
  return (
    <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
      <button
        onClick={() => onToggle('text')}
        disabled={disabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          mode === 'text'
            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
        title="Text mode"
      >
        <Keyboard size={14} />
        <span className="hidden sm:inline">Text</span>
      </button>
      <button
        onClick={() => onToggle('audio')}
        disabled={disabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          mode === 'audio'
            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
        title="Voice mode"
      >
        <Phone size={14} />
        <span className="hidden sm:inline">Voice</span>
      </button>
    </div>
  );
}
