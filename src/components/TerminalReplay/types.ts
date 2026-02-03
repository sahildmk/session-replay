/**
 * Represents a single frame in the terminal recording.
 * Compatible with asciinema v2 format.
 */
export interface TerminalFrame {
  /** Timestamp in seconds from the start of the recording */
  timestamp: number;
  /** The content to display (may include ANSI escape codes) */
  content: string;
  /** Event type: 'o' for output, 'i' for input */
  eventType?: 'o' | 'i';
}

/**
 * Optional header metadata for the recording (asciinema v2 format)
 */
export interface RecordingHeader {
  version: number;
  width: number;
  height: number;
  timestamp?: number;
  duration?: number;
  title?: string;
  env?: Record<string, string>;
}

/**
 * Parsed recording data
 */
export interface TerminalRecording {
  header?: RecordingHeader;
  frames: TerminalFrame[];
  totalDuration: number;
}

/**
 * Playback state
 */
export type PlaybackState = 'idle' | 'playing' | 'paused' | 'finished';

/**
 * Speed multiplier options
 */
export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2 | 4;

/**
 * Props for the main TerminalReplay component
 */
export interface TerminalReplayProps {
  /** JSONL string data or URL to fetch */
  data: string;
  /** Whether data is a URL to fetch */
  isUrl?: boolean;
  /** Auto-start playback */
  autoPlay?: boolean;
  /** Initial playback speed */
  initialSpeed?: PlaybackSpeed;
  /** Terminal width in characters (default: 80) */
  width?: number;
  /** Terminal height in lines (default: 24) */
  height?: number;
  /** Callback when playback completes */
  onComplete?: () => void;
  /** Callback on playback state change */
  onStateChange?: (state: PlaybackState) => void;
  /** Custom class name */
  className?: string;
}

/**
 * Return type for useTerminalReplay hook
 */
export interface UseTerminalReplayReturn {
  /** Current displayed content */
  displayContent: string;
  /** Current playback state */
  playbackState: PlaybackState;
  /** Current playback speed */
  speed: PlaybackSpeed;
  /** Current progress (0-1) */
  progress: number;
  /** Current timestamp in seconds */
  currentTime: number;
  /** Total duration in seconds */
  totalDuration: number;
  /** Start or resume playback */
  play: () => void;
  /** Pause playback */
  pause: () => void;
  /** Restart from beginning */
  restart: () => void;
  /** Set playback speed */
  setSpeed: (speed: PlaybackSpeed) => void;
  /** Seek to specific time */
  seek: (time: number) => void;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: string | null;
}
