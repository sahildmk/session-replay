import type { FC, MouseEvent } from 'react';
import type { PlaybackState, PlaybackSpeed } from './types';

interface TerminalControlsProps {
  playbackState: PlaybackState;
  speed: PlaybackSpeed;
  progress: number;
  currentTime: number;
  totalDuration: number;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onSeek: (time: number) => void;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 1.5, 2, 4];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const TerminalControls: FC<TerminalControlsProps> = ({
  playbackState,
  speed,
  progress,
  currentTime,
  totalDuration,
  onPlay,
  onPause,
  onRestart,
  onSpeedChange,
  onSeek
}) => {
  const handleProgressClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickPosition = (e.clientX - rect.left) / rect.width;
    const targetTime = clickPosition * totalDuration;
    onSeek(targetTime);
  };

  return (
    <div className="terminal-controls">
      <div className="controls-row">
        {/* Play/Pause Button */}
        <button
          className="control-button"
          onClick={playbackState === 'playing' ? onPause : onPlay}
          aria-label={playbackState === 'playing' ? 'Pause' : 'Play'}
        >
          {playbackState === 'playing' ? '⏸' : '▶'}
        </button>

        {/* Restart Button */}
        <button
          className="control-button"
          onClick={onRestart}
          aria-label="Restart"
        >
          ↺
        </button>

        {/* Progress Bar */}
        <div
          className="progress-bar-container"
          onClick={handleProgressClick}
          role="slider"
          aria-valuemin={0}
          aria-valuemax={totalDuration}
          aria-valuenow={currentTime}
          tabIndex={0}
        >
          <div
            className="progress-bar-fill"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {/* Time Display */}
        <span className="time-display">
          {formatTime(currentTime)} / {formatTime(totalDuration)}
        </span>

        {/* Speed Selector */}
        <select
          className="speed-selector"
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value) as PlaybackSpeed)}
          aria-label="Playback speed"
        >
          {SPEED_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}x
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
