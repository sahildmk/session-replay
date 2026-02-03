import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  TerminalRecording,
  PlaybackState,
  PlaybackSpeed,
  UseTerminalReplayReturn
} from './types';
import { parseJsonlRecording, fetchJsonlRecording } from '../../utils/jsonlParser';

interface UseTerminalReplayOptions {
  data: string;
  isUrl?: boolean;
  autoPlay?: boolean;
  initialSpeed?: PlaybackSpeed;
  onComplete?: () => void;
  onStateChange?: (state: PlaybackState) => void;
}

export function useTerminalReplay(options: UseTerminalReplayOptions): UseTerminalReplayReturn {
  const {
    data,
    isUrl = false,
    autoPlay = false,
    initialSpeed = 1,
    onComplete,
    onStateChange
  } = options;

  // State
  const [recording, setRecording] = useState<TerminalRecording | null>(null);
  const [displayContent, setDisplayContent] = useState('');
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [speed, setSpeedState] = useState<PlaybackSpeed>(initialSpeed);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Refs for animation loop
  const animationFrameRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(0);
  const currentFrameIndexRef = useRef(0);
  const accumulatedContentRef = useRef('');
  const playbackStateRef = useRef<PlaybackState>('idle');

  // Keep playback state ref in sync
  useEffect(() => {
    playbackStateRef.current = playbackState;
  }, [playbackState]);

  // Load recording data
  useEffect(() => {
    let cancelled = false;

    async function loadRecording() {
      setIsLoading(true);
      setError(null);

      try {
        const parsed = isUrl
          ? await fetchJsonlRecording(data)
          : parseJsonlRecording(data);

        if (!cancelled) {
          setRecording(parsed);
          setIsLoading(false);

          if (autoPlay && parsed.frames.length > 0) {
            // Small delay before auto-play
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

  // Main animation loop using requestAnimationFrame
  useEffect(() => {
    if (playbackState !== 'playing' || !recording || recording.frames.length === 0) {
      return;
    }

    const frames = recording.frames;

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

      setCurrentTime(prevTime => {
        const newTime = prevTime + deltaSeconds;

        // Process all frames up to the current time
        while (
          currentFrameIndexRef.current < frames.length &&
          frames[currentFrameIndexRef.current].timestamp <= newTime
        ) {
          const frame = frames[currentFrameIndexRef.current];
          accumulatedContentRef.current += frame.content;
          currentFrameIndexRef.current++;
        }

        setDisplayContent(accumulatedContentRef.current);

        // Check if finished
        if (currentFrameIndexRef.current >= frames.length) {
          setPlaybackState('finished');
          onComplete?.();
          return newTime;
        }

        return newTime;
      });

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
  }, [playbackState, recording, speed, onComplete]);

  // Control functions
  const play = useCallback(() => {
    if (playbackState === 'finished') {
      // Restart if finished
      currentFrameIndexRef.current = 0;
      accumulatedContentRef.current = '';
      setCurrentTime(0);
      setDisplayContent('');
    }
    lastTimestampRef.current = 0;
    setPlaybackState('playing');
  }, [playbackState]);

  const pause = useCallback(() => {
    setPlaybackState('paused');
  }, []);

  const restart = useCallback(() => {
    currentFrameIndexRef.current = 0;
    accumulatedContentRef.current = '';
    lastTimestampRef.current = 0;
    setCurrentTime(0);
    setDisplayContent('');
    setPlaybackState('playing');
  }, []);

  const seek = useCallback((targetTime: number) => {
    if (!recording) return;

    // Rebuild content up to target time
    let content = '';
    let frameIndex = 0;

    for (let i = 0; i < recording.frames.length; i++) {
      if (recording.frames[i].timestamp <= targetTime) {
        content += recording.frames[i].content;
        frameIndex = i + 1;
      } else {
        break;
      }
    }

    accumulatedContentRef.current = content;
    currentFrameIndexRef.current = frameIndex;
    lastTimestampRef.current = 0;
    setCurrentTime(targetTime);
    setDisplayContent(content);

    if (frameIndex >= recording.frames.length) {
      setPlaybackState('finished');
    }
  }, [recording]);

  const setSpeed = useCallback((newSpeed: PlaybackSpeed) => {
    lastTimestampRef.current = 0; // Reset timestamp to avoid jump
    setSpeedState(newSpeed);
  }, []);

  const progress = recording && recording.totalDuration > 0
    ? currentTime / recording.totalDuration
    : 0;

  return {
    displayContent,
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
    isLoading,
    error
  };
}
