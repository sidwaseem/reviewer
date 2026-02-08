'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, MicOff, Square, Settings, Loader2, Volume2 } from 'lucide-react';

interface AudioControlsProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isPlayingResponse: boolean;
  volume: number;
  onStartListening: () => void;
  onStopListening: () => void;
  onEndCall: () => void;
  onOpenSettings: () => void;
  interviewActive?: boolean;
  interviewStage?: string;
  questionNumber?: number;
  error?: string | null;
}

function getStatusText(props: AudioControlsProps): string {
  if (props.error) return 'Error';
  if (props.isPlayingResponse) return 'Agent is speaking...';
  if (props.isProcessing) return 'Processing...';
  if (props.isSpeaking) return 'Listening...';
  if (props.isListening) return 'Waiting for speech...';
  return 'Tap mic to speak';
}

function getStatusColor(props: AudioControlsProps): string {
  if (props.error) return 'text-red-400';
  if (props.isPlayingResponse) return 'text-blue-400';
  if (props.isProcessing) return 'text-yellow-400';
  if (props.isSpeaking || props.isListening) return 'text-green-400';
  return 'text-gray-400';
}

export function AudioControls(props: AudioControlsProps) {
  const {
    isListening,
    isSpeaking,
    isProcessing,
    isPlayingResponse,
    volume,
    onStartListening,
    onStopListening,
    onEndCall,
    onOpenSettings,
    interviewActive,
    interviewStage,
    questionNumber,
    error,
  } = props;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);

  // Waveform visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Draw waveform bars based on volume
      const barCount = 40;
      const barWidth = w / barCount - 1;
      const activeColor = isSpeaking ? '#22c55e' : isPlayingResponse ? '#3b82f6' : '#6b7280';

      for (let i = 0; i < barCount; i++) {
        // Create a wave pattern influenced by volume
        const baseHeight = 4;
        const volumeInfluence = isListening || isPlayingResponse ? volume * 60 : 0;
        const waveOffset = Math.sin((i / barCount) * Math.PI * 4 + Date.now() / 200) * 0.5 + 0.5;
        const barHeight = baseHeight + waveOffset * volumeInfluence;

        ctx.fillStyle = activeColor;
        ctx.fillRect(
          i * (barWidth + 1),
          (h - barHeight) / 2,
          barWidth,
          barHeight,
        );
      }

      animFrameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isListening, isSpeaking, isPlayingResponse, volume]);

  const handleMicClick = () => {
    if (isProcessing || isPlayingResponse) return;
    if (isListening) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  const micActive = isListening || isSpeaking;
  const statusText = getStatusText(props);
  const statusColor = getStatusColor(props);

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
      {/* Interview badge */}
      {interviewActive && (
        <div className="flex items-center justify-center gap-2 mb-3">
          <span className="px-2 py-0.5 text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-full">
            Interview Mode
          </span>
          {interviewStage && (
            <span className="text-xs text-gray-500 capitalize">
              {interviewStage} — Q{questionNumber || 1}
            </span>
          )}
        </div>
      )}

      {/* Waveform */}
      <div className="flex items-center justify-center mb-3">
        <canvas
          ref={canvasRef}
          width={320}
          height={40}
          className="w-full max-w-xs h-10 rounded-lg bg-gray-50 dark:bg-gray-800"
        />
      </div>

      {/* Status text */}
      <p className={`text-center text-sm mb-4 ${statusColor}`}>
        {error || statusText}
      </p>

      {/* Controls */}
      <div className="flex items-center justify-center gap-6">
        {/* End Call */}
        <button
          onClick={onEndCall}
          className="flex items-center gap-1.5 px-4 py-2 text-sm bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
        >
          <Square size={14} />
          End Call
        </button>

        {/* Mic Button */}
        <button
          onClick={handleMicClick}
          disabled={isProcessing || isPlayingResponse}
          className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            micActive
              ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/30'
              : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'
          }`}
        >
          {isProcessing ? (
            <Loader2 size={24} className="animate-spin" />
          ) : isPlayingResponse ? (
            <Volume2 size={24} />
          ) : micActive ? (
            <Mic size={24} />
          ) : (
            <MicOff size={24} />
          )}

          {/* Pulsing ring when active */}
          {micActive && (
            <span className="absolute inset-0 rounded-full border-2 border-green-400 animate-ping opacity-30" />
          )}
        </button>

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className="flex items-center gap-1.5 px-4 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <Settings size={14} />
          Settings
        </button>
      </div>
    </div>
  );
}
