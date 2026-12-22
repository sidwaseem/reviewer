'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Send, Loader2, Paperclip, FileText, X } from 'lucide-react';
import { AttachmentMetadata, ChatMode } from '@/types/chat';
import { AudioControls } from './AudioControls';

export interface ChatAttachment {
  extractedText: string;
  metadata: AttachmentMetadata;
}

interface AudioControlState {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isPlayingResponse: boolean;
  volume: number;
  interviewActive?: boolean;
  interviewStage?: string;
  questionNumber?: number;
  error?: string | null;
}

interface ChatInputProps {
  onSend: (message: string, attachment?: ChatAttachment) => void;
  isLoading?: boolean;
  suggestions?: string[];
  placeholder?: string;
  disabled?: boolean;
  mode?: ChatMode;
  audioState?: AudioControlState;
  onStartListening?: () => void;
  onStopListening?: () => void;
  onEndCall?: () => void;
  onOpenAudioSettings?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatInput({
  onSend,
  isLoading = false,
  suggestions = [],
  placeholder = 'Type a message...',
  disabled = false,
  mode = 'text',
  audioState,
  onStartListening,
  onStopListening,
  onEndCall,
  onOpenAudioSettings,
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [message]);

  const handleSend = () => {
    const hasContent = message.trim() || attachment;
    if (hasContent && !isLoading && !disabled) {
      onSend(message.trim(), attachment || undefined);
      setMessage('');
      setAttachment(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (!isLoading && !disabled) {
      onSend(suggestion);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so same file can be re-selected
    e.target.value = '';
    setPendingFile(file);
    setUploadError(null);
    setShowUploadModal(true);
  };

  const handleReplaceCV = async () => {
    if (!pendingFile) return;
    setShowUploadModal(false);
    setIsUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', pendingFile);

      const response = await fetch('/api/cv/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to upload CV');
      }

      // Auto-fill a message about the new CV
      setMessage(`I just uploaded a new CV (${pendingFile.name}). Can you review it?`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload CV');
    } finally {
      setIsUploading(false);
      setPendingFile(null);
    }
  };

  const handleChatOnly = async () => {
    if (!pendingFile) return;
    setShowUploadModal(false);
    setIsUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', pendingFile);

      const response = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to process file');
      }

      const data = await response.json();

      setAttachment({
        extractedText: data.extractedText,
        metadata: {
          fileName: data.fileName,
          fileType: data.fileType,
          fileUrl: data.fileUrl,
          textPreview: data.textPreview,
          fileSizeBytes: data.fileSizeBytes,
          uploadedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to process file');
    } finally {
      setIsUploading(false);
      setPendingFile(null);
    }
  };

  const canSend = (message.trim() || attachment) && !isLoading && !disabled;

  // Audio mode: render AudioControls instead of text input
  if (mode === 'audio' && audioState) {
    return (
      <AudioControls
        isListening={audioState.isListening}
        isSpeaking={audioState.isSpeaking}
        isProcessing={audioState.isProcessing}
        isPlayingResponse={audioState.isPlayingResponse}
        volume={audioState.volume}
        onStartListening={onStartListening || (() => {})}
        onStopListening={onStopListening || (() => {})}
        onEndCall={onEndCall || (() => {})}
        onOpenSettings={onOpenAudioSettings || (() => {})}
        interviewActive={audioState.interviewActive}
        interviewStage={audioState.interviewStage}
        questionNumber={audioState.questionNumber}
        error={audioState.error}
      />
    );
  }

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionClick(suggestion)}
              disabled={isLoading || disabled}
              className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Upload error */}
      {uploadError && (
        <div className="flex items-center gap-2 mb-3 p-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
          <span className="flex-1">{uploadError}</span>
          <button onClick={() => setUploadError(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Attachment preview */}
      {attachment && (
        <div className="flex items-center gap-3 mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <FileText size={20} className="text-blue-600 dark:text-blue-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
              {attachment.metadata.fileName}
            </p>
            <p className="text-xs text-gray-500">
              {formatFileSize(attachment.metadata.fileSizeBytes)}
            </p>
          </div>
          <button
            onClick={() => setAttachment(null)}
            className="p-1 hover:bg-blue-100 dark:hover:bg-blue-800 rounded transition-colors"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>
      )}

      {/* Upload modal */}
      {showUploadModal && pendingFile && (
        <div className="mb-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
            Upload: {pendingFile.name}
          </p>
          <p className="text-xs text-gray-500 mb-3">
            {formatFileSize(pendingFile.size)} — What would you like to do?
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleReplaceCV}
              className="flex-1 px-3 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Replace My CV
            </button>
            <button
              onClick={handleChatOnly}
              className="flex-1 px-3 py-2 text-sm bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-lg transition-colors"
            >
              Attach for This Chat Only
            </button>
          </div>
          <button
            onClick={() => { setShowUploadModal(false); setPendingFile(null); }}
            className="mt-2 w-full text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="flex items-end gap-2">
        {/* Paperclip button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || disabled || isUploading}
          className="flex-shrink-0 w-10 h-10 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="Attach a file"
        >
          {isUploading ? (
            <Loader2 size={20} className="animate-spin text-gray-500" />
          ) : (
            <Paperclip size={20} className="text-gray-500" />
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading || disabled}
            rows={1}
            className="w-full resize-none rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-4 py-3 pr-12 text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        <button
          onClick={handleSend}
          disabled={!canSend}
          className="flex-shrink-0 w-12 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
        >
          {isLoading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Send size={20} />
          )}
        </button>
      </div>

      <p className="text-xs text-gray-500 mt-2 text-center">
        Press Enter to send, Shift+Enter for new line
      </p>
    </div>
  );
}
