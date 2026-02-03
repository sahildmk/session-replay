import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  SessionRecording,
  ProcessedMessage,
  PlaybackState,
  PlaybackSpeed,
  UseSessionReplayOptions,
  UseSessionReplayReturn,
} from './types';
import { parseSessionRecording, fetchSessionRecording } from './sessionParser';

const DEFAULT_INACTIVITY_THRESHOLD = 3; // seconds

export function useSessionReplay(options: UseSessionReplayOptions): UseSessionReplayReturn {
  const {
    data,
    isUrl = false,
    autoPlay = false,
    initialSpeed = 1,
    skipInactivity: initialSkipInactivity = true,
    inactivityThreshold = DEFAULT_INACTIVITY_THRESHOLD,
    onComplete,
    onStateChange,
  } = options;

  // State
  const [recording, setRecording] = useState<SessionRecording | null>(null);
  const [visibleMessages, setVisibleMessages] = useState<ProcessedMessage[]>([]);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [speed, setSpeedState] = useState<PlaybackSpeed>(initialSpeed);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [skipInactivity, setSkipInactivity] = useState(initialSkipInactivity);

  // Refs for animation loop
  const animationFrameRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(0);
  const playbackStateRef = useRef<PlaybackState>('idle');
  const skipInactivityRef = useRef(initialSkipInactivity);

  // Keep refs in sync
  useEffect(() => {
    playbackStateRef.current = playbackState;
  }, [playbackState]);

  useEffect(() => {
    skipInactivityRef.current = skipInactivity;
  }, [skipInactivity]);

  // Load recording data
  useEffect(() => {
    let cancelled = false;

    async function loadRecording() {
      setIsLoading(true);
      setError(null);

      try {
        const parsed = isUrl
          ? await fetchSessionRecording(data)
          : parseSessionRecording(data);

        if (!cancelled) {
          setRecording(parsed);
          setIsLoading(false);

          if (autoPlay && parsed.messages.length > 0) {
            setTimeout(() => {
              if (!cancelled) setPlaybackState('playing');
            }, 100);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load recording');
          setIsLoading(false);
        }
      }
    }

    loadRecording();
    return () => { cancelled = true; };
  }, [data, isUrl, autoPlay]);

  // Notify state changes
  useEffect(() => {
    onStateChange?.(playbackState);
  }, [playbackState, onStateChange]);

  // Ref to track current time for animation loop (avoids stale closure issues)
  const currentTimeRef = useRef(0);

  // Keep currentTimeRef in sync
  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Main animation loop
  useEffect(() => {
    if (playbackState !== 'playing' || !recording || recording.messages.length === 0) {
      return;
    }

    const messages = recording.messages;
    const totalDuration = recording.totalDuration;

    function tick(timestamp: number) {
      if (playbackStateRef.current !== 'playing') {
        return;
      }

      if (lastTimestampRef.current === 0) {
        lastTimestampRef.current = timestamp;
      }

      // Calculate elapsed time with speed multiplier
      const deltaMs = (timestamp - lastTimestampRef.current) * speed;
      const deltaSeconds = deltaMs / 1000;
      lastTimestampRef.current = timestamp;

      let newTime = currentTimeRef.current + deltaSeconds;

      // Skip inactivity: find next message and jump to it if gap is too large
      if (skipInactivityRef.current) {
        const nextMessage = messages.find(m => m.timestamp > currentTimeRef.current);
        if (nextMessage) {
          const gapToNext = nextMessage.timestamp - currentTimeRef.current;
          // If the gap is larger than threshold and we haven't reached the next message yet
          if (gapToNext > inactivityThreshold && newTime < nextMessage.timestamp) {
            // Jump to just before the next message (small buffer for smooth appearance)
            newTime = nextMessage.timestamp - 0.1;
          }
        }
      }

      // Check if finished (past last message by a small margin)
      if (newTime >= totalDuration + 0.5) {
        setCurrentTime(totalDuration);
        setVisibleMessages(messages);
        setPlaybackState('finished');
        onComplete?.();
        return;
      }

      // Update time and visible messages
      currentTimeRef.current = newTime;
      setCurrentTime(newTime);

      // Find all messages that should be visible
      const visible = messages.filter(m => m.timestamp <= newTime);
      setVisibleMessages(visible);

      if (playbackStateRef.current === 'playing') {
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    }

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [playbackState, recording, speed, inactivityThreshold, onComplete]);

  // Control functions
  const play = useCallback(() => {
    if (playbackState === 'finished') {
      currentTimeRef.current = 0;
      setCurrentTime(0);
      setVisibleMessages([]);
    }
    lastTimestampRef.current = 0;
    setPlaybackState('playing');
  }, [playbackState]);

  const pause = useCallback(() => {
    setPlaybackState('paused');
  }, []);

  const restart = useCallback(() => {
    lastTimestampRef.current = 0;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setVisibleMessages([]);
    setPlaybackState('playing');
  }, []);

  const seek = useCallback((targetTime: number) => {
    if (!recording) return;

    const clampedTime = Math.max(0, Math.min(targetTime, recording.totalDuration));
    const visible = recording.messages.filter(m => m.timestamp <= clampedTime);

    lastTimestampRef.current = 0;
    currentTimeRef.current = clampedTime;
    setCurrentTime(clampedTime);
    setVisibleMessages(visible);

    if (clampedTime >= recording.totalDuration) {
      setPlaybackState('finished');
    }
  }, [recording]);

  const setSpeed = useCallback((newSpeed: PlaybackSpeed) => {
    lastTimestampRef.current = 0;
    setSpeedState(newSpeed);
  }, []);

  const progress = recording && recording.totalDuration > 0
    ? currentTime / recording.totalDuration
    : 0;

  return {
    visibleMessages,
    playbackState,
    speed,
    progress: Math.min(progress, 1),
    currentTime,
    totalDuration: recording?.totalDuration ?? 0,
    play,
    pause,
    restart,
    setSpeed,
    seek,
    skipInactivity,
    setSkipInactivity,
    isLoading,
    error,
  };
}
