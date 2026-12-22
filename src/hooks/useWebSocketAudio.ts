'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface WebSocketAudioCallbacks {
  onTranscription?: (text: string, language?: string, duration?: number) => void;
  onToken?: (content: string) => void;
  onMetadata?: (metadata: Record<string, unknown>) => void;
  onInterviewState?: (state: Record<string, unknown>) => void;
  onAudioChunk?: (audioData: ArrayBuffer) => void;
  onTurnComplete?: (messageId?: string) => void;
  onError?: (message: string) => void;
  onDone?: (messageId?: string) => void;
}

interface UseWebSocketAudioReturn {
  connect: (conversationId: string, userId: string) => void;
  disconnect: () => void;
  sendAudio: (blob: Blob) => Promise<void>;
  sendCommand: (command: Record<string, unknown>) => void;
  isConnected: boolean;
  isReconnecting: boolean;
}

export function useWebSocketAudio(callbacks: WebSocketAudioCallbacks): UseWebSocketAudioReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbacksRef = useRef(callbacks);
  const connectionParams = useRef<{ conversationId: string; userId: string } | null>(null);

  // Keep callbacks ref up to date
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    const cb = callbacksRef.current;

    if (event.data instanceof ArrayBuffer) {
      // Binary frame: TTS audio chunk
      cb.onAudioChunk?.(event.data);
      return;
    }

    if (event.data instanceof Blob) {
      // Convert Blob to ArrayBuffer
      event.data.arrayBuffer().then((buffer) => {
        cb.onAudioChunk?.(buffer);
      });
      return;
    }

    // Text frame: JSON event
    try {
      const msg = JSON.parse(event.data);

      switch (msg.type) {
        case 'transcription':
          cb.onTranscription?.(msg.text, msg.language, msg.duration_seconds);
          break;
        case 'token':
          cb.onToken?.(msg.content);
          break;
        case 'metadata':
          cb.onMetadata?.(msg);
          break;
        case 'interview_state':
          cb.onInterviewState?.(msg);
          break;
        case 'turn_complete':
          cb.onTurnComplete?.(msg.message_id);
          break;
        case 'done':
          cb.onDone?.(msg.message_id);
          break;
        case 'error':
          cb.onError?.(msg.message);
          break;
        case 'config_ack':
        case 'session_ended':
          break;
        default:
          break;
      }
    } catch {
      // Ignore unparseable messages
    }
  }, []);

  const attemptReconnect = useCallback(() => {
    if (!connectionParams.current) return;
    if (reconnectAttempts.current >= 5) {
      setIsReconnecting(false);
      callbacksRef.current.onError?.('Connection lost. Please reconnect.');
      return;
    }

    setIsReconnecting(true);
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
    reconnectAttempts.current += 1;

    reconnectTimer.current = setTimeout(() => {
      const { conversationId, userId } = connectionParams.current!;
      connectInternal(conversationId, userId);
    }, delay);
  }, []);

  const connectInternal = useCallback((conversationId: string, userId: string) => {
    // Determine WebSocket URL from AI service URL
    const aiServiceUrl = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';
    const wsUrl = aiServiceUrl
      .replace(/^http/, 'ws')
      + `/api/chat/audio/ws/${conversationId}?user_id=${userId}`;

    const ws = new WebSocket(wsUrl);
    ws.binaryType = 'arraybuffer';

    ws.onopen = () => {
      setIsConnected(true);
      setIsReconnecting(false);
      reconnectAttempts.current = 0;
    };

    ws.onmessage = handleMessage;

    ws.onclose = (event) => {
      setIsConnected(false);
      wsRef.current = null;

      // Only attempt reconnect if not a clean close
      if (event.code !== 1000 && event.code !== 4001 && connectionParams.current) {
        attemptReconnect();
      }
    };

    ws.onerror = () => {
      callbacksRef.current.onError?.('WebSocket connection error');
    };

    wsRef.current = ws;
  }, [handleMessage, attemptReconnect]);

  const connect = useCallback((conversationId: string, userId: string) => {
    // Close existing connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    connectionParams.current = { conversationId, userId };
    reconnectAttempts.current = 0;
    connectInternal(conversationId, userId);
  }, [connectInternal]);

  const disconnect = useCallback(() => {
    connectionParams.current = null;
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    if (wsRef.current) {
      // Send end_session command before closing
      try {
        wsRef.current.send(JSON.stringify({ type: 'end_session' }));
      } catch {
        // Ignore if already closed
      }
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsReconnecting(false);
  }, []);

  const sendAudio = useCallback(async (blob: Blob) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      callbacksRef.current.onError?.('Not connected');
      return;
    }

    const buffer = await blob.arrayBuffer();
    wsRef.current.send(buffer);
  }, []);

  const sendCommand = useCallback((command: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      callbacksRef.current.onError?.('Not connected');
      return;
    }
    wsRef.current.send(JSON.stringify(command));
  }, []);

  return {
    connect,
    disconnect,
    sendAudio,
    sendCommand,
    isConnected,
    isReconnecting,
  };
}
