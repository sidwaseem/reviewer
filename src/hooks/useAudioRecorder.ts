'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface UseAudioRecorderOptions {
  silenceThreshold?: number;     // Volume below this = silence (0-1)
  silenceTimeout?: number;       // ms of silence before auto-stop
  onSpeechEnd?: (audioBlob: Blob) => void;
}

interface UseAudioRecorderReturn {
  startListening: () => Promise<void>;
  stopListening: () => void;
  isListening: boolean;
  isSpeaking: boolean;
  volume: number;              // 0-1 current mic volume
  error: string | null;
  hasPermission: boolean | null;
}

export function useAudioRecorder({
  silenceThreshold = 0.02,
  silenceTimeout = 1500,
  onSpeechEnd,
}: UseAudioRecorderOptions = {}): UseAudioRecorderReturn {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasSpeechRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    mediaRecorderRef.current = null;
    streamRef.current = null;
    analyserRef.current = null;
    audioContextRef.current = null;
    chunksRef.current = [];
    hasSpeechRef.current = false;
  }, []);

  const monitorVolume = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const dataArray = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (!analyserRef.current) return;

      analyser.getByteTimeDomainData(dataArray);

      // Calculate RMS volume
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const val = (dataArray[i] - 128) / 128;
        sum += val * val;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      setVolume(rms);

      // VAD: detect speech vs silence
      if (rms > silenceThreshold) {
        setIsSpeaking(true);
        hasSpeechRef.current = true;
        // Clear silence timer if user starts speaking again
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
      } else if (hasSpeechRef.current) {
        setIsSpeaking(false);
        // Start silence timer if not already running
        if (!silenceTimerRef.current) {
          silenceTimerRef.current = setTimeout(() => {
            // Silence detected after speech → stop recording
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }, silenceTimeout);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [silenceThreshold, silenceTimeout]);

  const startListening = useCallback(async () => {
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasPermission(true);
      streamRef.current = stream;

      // Setup Web Audio API for volume monitoring / VAD
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Determine supported MIME type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      hasSpeechRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }

        setIsListening(false);
        setIsSpeaking(false);
        setVolume(0);

        if (chunksRef.current.length > 0 && hasSpeechRef.current) {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          onSpeechEnd?.(blob);
        }

        chunksRef.current = [];
        hasSpeechRef.current = false;

        // Stop tracks
        stream.getTracks().forEach((t) => t.stop());
        if (audioContext.state !== 'closed') {
          audioContext.close();
        }
        streamRef.current = null;
        audioContextRef.current = null;
        analyserRef.current = null;
      };

      recorder.start(100); // Collect data every 100ms
      setIsListening(true);
      monitorVolume();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setHasPermission(false);
        setError('Microphone permission denied. Please allow microphone access in your browser settings.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to start audio recording');
      }
    }
  }, [monitorVolume, onSpeechEnd]);

  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return {
    startListening,
    stopListening,
    isListening,
    isSpeaking,
    volume,
    error,
    hasPermission,
  };
}
