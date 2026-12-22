'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface UseBrowserSpeechOptions {
  language?: string;
  continuous?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onSpeechEnd?: (finalTranscript: string) => void;
  onError?: (error: string) => void;
}

interface UseBrowserSpeechReturn {
  // STT
  startListening: () => void;
  stopListening: () => void;
  isListening: boolean;
  transcript: string;

  // TTS
  speak: (text: string) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;

  // Capabilities
  hasSTT: boolean;
  hasTTS: boolean;
}

export function useBrowserSpeech({
  language = 'en-US',
  continuous = true,
  onResult,
  onSpeechEnd,
  onError,
}: UseBrowserSpeechOptions = {}): UseBrowserSpeechReturn {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);
  const finalTranscriptRef = useRef('');

  // Feature detection
  const hasSTT = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch { /* ignore */ }
      }
      if (hasTTS) {
        window.speechSynthesis.cancel();
      }
    };
  }, [hasTTS]);

  // --- STT ---
  const startListening = useCallback(() => {
    if (!hasSTT) {
      onError?.('Speech recognition is not supported in this browser');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.lang = language;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    finalTranscriptRef.current = '';
    setTranscript('');

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = '';
      let finalPart = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalPart += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      if (finalPart) {
        finalTranscriptRef.current += finalPart;
      }

      const currentTranscript = finalTranscriptRef.current + interimTranscript;
      setTranscript(currentTranscript);
      onResult?.(currentTranscript, !!finalPart);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (finalTranscriptRef.current.trim()) {
        onSpeechEnd?.(finalTranscriptRef.current.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        onError?.('Microphone permission denied');
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        onError?.(`Speech recognition error: ${event.error}`);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [hasSTT, language, continuous, onResult, onSpeechEnd, onError]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  }, []);

  // --- TTS ---
  const speak = useCallback((text: string) => {
    if (!hasTTS) {
      onError?.('Speech synthesis is not supported in this browser');
      return;
    }

    // Cancel any current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [hasTTS, language, onError]);

  const stopSpeaking = useCallback(() => {
    if (hasTTS) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [hasTTS]);

  return {
    startListening,
    stopListening,
    isListening,
    transcript,
    speak,
    stopSpeaking,
    isSpeaking,
    hasSTT,
    hasTTS,
  };
}
