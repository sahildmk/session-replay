/**
 * Types for Claude Code session replay
 */

// Reuse playback types from TerminalReplay
export type PlaybackState = 'idle' | 'playing' | 'paused' | 'finished';
export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2 | 4;

// Raw JSONL entry types
export type SessionEventType = 'assistant' | 'user' | 'progress' | 'system' | 'queue-operation';

export interface ThinkingContent {
  type: 'thinking';
  thinking: string;
  signature?: string;
}

export interface ToolUseContent {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, unknown>;
  caller?: { type: string };
}

export interface TextContent {
  type: 'text';
  text: string;
}

export interface ToolResultContent {
  type: 'tool_result';
  tool_use_id: string;
  content: string;
  is_error?: boolean;
}

export type ContentBlock = ThinkingContent | ToolUseContent | TextContent | ToolResultContent;

export interface SessionMessage {
  role: 'assistant' | 'user';
  content: ContentBlock[] | string;
  model?: string;
  id?: string;
}

export interface ToolUseResult {
  stdout?: string;
  stderr?: string;
  interrupted?: boolean;
  isImage?: boolean;
}

export interface ProgressData {
  type: string;
  output?: string;
  fullOutput?: string;
  elapsedTimeSeconds?: number;
}

export interface SessionEntry {
  parentUuid?: string;
  uuid: string;
  type: SessionEventType;
  timestamp: string;
  sessionId: string;
  cwd?: string;
  gitBranch?: string;
  message?: SessionMessage;
  toolUseResult?: ToolUseResult;
  data?: ProgressData;
  isMeta?: boolean;
  toolUseID?: string;
  parentToolUseID?: string;
}

// Processed types for rendering
export interface ProcessedBlock {
  id: string;
  type: 'thinking' | 'tool_use' | 'tool_result' | 'text' | 'user_text';
  content: string;
  metadata?: {
    toolName?: string;
    toolDescription?: string;
    toolUseId?: string;
    command?: string;
    isError?: boolean;
    stdout?: string;
    stderr?: string;
  };
}

export interface ProcessedMessage {
  id: string;
  timestamp: number; // Seconds from start
  absoluteTimestamp: Date;
  role: 'user' | 'assistant';
  blocks: ProcessedBlock[];
}

export interface SessionRecording {
  messages: ProcessedMessage[];
  totalDuration: number;
  startTime: Date;
  sessionId?: string;
  gitBranch?: string;
}

// Component props
export interface SessionReplayProps {
  data: string;
  isUrl?: boolean;
  autoPlay?: boolean;
  initialSpeed?: PlaybackSpeed;
  skipInactivity?: boolean;
  inactivityThreshold?: number; // Seconds - gaps longer than this will be skipped (default: 3)
  showThinkingByDefault?: boolean;
  onComplete?: () => void;
  onStateChange?: (state: PlaybackState) => void;
  className?: string;
  width?: number | string;
  height?: number | string;
}

export interface UseSessionReplayOptions {
  data: string;
  isUrl?: boolean;
  autoPlay?: boolean;
  initialSpeed?: PlaybackSpeed;
  skipInactivity?: boolean;
  inactivityThreshold?: number; // Seconds - gaps longer than this will be skipped
  onComplete?: () => void;
  onStateChange?: (state: PlaybackState) => void;
}

export interface UseSessionReplayReturn {
  visibleMessages: ProcessedMessage[];
  playbackState: PlaybackState;
  speed: PlaybackSpeed;
  progress: number;
  currentTime: number;
  totalDuration: number;
  play: () => void;
  pause: () => void;
  restart: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  seek: (time: number) => void;
  skipInactivity: boolean;
  setSkipInactivity: (skip: boolean) => void;
  isLoading: boolean;
  error: string | null;
}
