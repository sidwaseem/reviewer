'use client';

import { X } from 'lucide-react';
import { AudioProvider } from '@/types/chat';

interface AudioSettingsProps {
  provider: AudioProvider;
  onProviderChange: (provider: AudioProvider) => void;
  autoListen: boolean;
  onAutoListenChange: (autoListen: boolean) => void;
  onClose: () => void;
  hasBrowserSTT: boolean;
}

export function AudioSettings({
  provider,
  onProviderChange,
  autoListen,
  onAutoListenChange,
  onClose,
  hasBrowserSTT,
}: AudioSettingsProps) {
  return (
    <div className="absolute bottom-full right-0 mb-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 p-4 z-50">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Audio Settings</h4>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
        >
          <X size={14} className="text-gray-500" />
        </button>
      </div>

      {/* Provider selection */}
      <div className="mb-4">
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 block">
          Audio Provider
        </label>
        <div className="space-y-2">
          <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer">
            <input
              type="radio"
              name="audioProvider"
              value="openai"
              checked={provider === 'openai'}
              onChange={() => onProviderChange('openai')}
              className="mt-0.5"
            />
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">HD Audio</p>
              <p className="text-xs text-gray-500">OpenAI Whisper + TTS. Higher quality, requires API key.</p>
            </div>
          </label>

          <label className={`flex items-start gap-3 p-2 rounded-lg cursor-pointer ${
            hasBrowserSTT
              ? 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
              : 'opacity-50 cursor-not-allowed'
          }`}>
            <input
              type="radio"
              name="audioProvider"
              value="browser"
              checked={provider === 'browser'}
              onChange={() => hasBrowserSTT && onProviderChange('browser')}
              disabled={!hasBrowserSTT}
              className="mt-0.5"
            />
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Basic Audio</p>
              <p className="text-xs text-gray-500">
                {hasBrowserSTT
                  ? 'Browser speech APIs. Free, lower quality.'
                  : 'Not available in this browser.'}
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Auto-listen toggle */}
      <div className="flex items-center justify-between p-2">
        <div>
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Auto-listen</p>
          <p className="text-xs text-gray-500">Re-activate mic after agent speaks</p>
        </div>
        <button
          onClick={() => onAutoListenChange(!autoListen)}
          className={`relative w-10 h-6 rounded-full transition-colors ${
            autoListen ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              autoListen ? 'translate-x-4' : ''
            }`}
          />
        </button>
      </div>
    </div>
  );
}
