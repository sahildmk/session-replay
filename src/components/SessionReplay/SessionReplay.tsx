import type { FC } from 'react';
import { useEffect, useRef } from 'react';
import { useSessionReplay } from './useSessionReplay';
import { MessageBlock } from './MessageBlock';
import type { SessionReplayProps, PlaybackSpeed } from './types';
import './SessionReplay.css';

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 1.5, 2, 4];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const SessionReplay: FC<SessionReplayProps> = ({
  data,
  isUrl = false,
  autoPlay = true,
  initialSpeed = 1,
  skipInactivity: initialSkipInactivity = true,
  inactivityThreshold = 3,
  showThinkingByDefault = false,
  onComplete,
  onStateChange,
  className = '',
  width,
  height,
}) => {
  const {
    visibleMessages,
    playbackState,
    speed,
    progress,
    currentTime,
    totalDuration,
    play,
    pause,
    restart,
    setSpeed,
    seek,
    skipInactivity,
    setSkipInactivity,
    isLoading,
    error,
  } = useSessionReplay({
    data,
    isUrl,
    autoPlay,
    initialSpeed,
    skipInactivity: initialSkipInactivity,
    inactivityThreshold,
    onComplete,
    onStateChange,
  });

  // Auto-scroll to bottom
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [visibleMessages]);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickPosition = (e.clientX - rect.left) / rect.width;
    const targetTime = clickPosition * totalDuration;
    seek(targetTime);
  };

  if (error) {
    return (
      <div className={`session-replay session-error ${className}`}>
        <p>Error loading session: {error}</p>
      </div>
    );
  }

  const containerStyle: React.CSSProperties = {
    ...(width !== undefined && { width }),
    ...(height !== undefined && { height }),
  };

  return (
    <div className={`session-replay ${className}`} style={containerStyle}>
      {/* Terminal Header Bar */}
      <div className="session-header">
        <div className="session-buttons">
          <span className="session-button close" />
          <span className="session-button minimize" />
          <span className="session-button maximize" />
        </div>
        <span className="session-title">Claude Code Session</span>
      </div>

      {/* Session Content Area */}
      <div className="session-content-wrapper">
        <div className="session-content" ref={contentRef}>
          {visibleMessages.map(message => (
            <MessageBlock
              key={message.id}
              message={message}
              showThinkingByDefault={showThinkingByDefault}
            />
          ))}

          {/* Cursor */}
          {(playbackState === 'playing' || playbackState === 'paused') && (
            <span className={`session-cursor ${playbackState === 'playing' ? 'blinking' : ''}`}>
              ▋
            </span>
          )}
        </div>

        {/* Loading Overlay */}
        {isLoading && (
          <div className="session-loading">
            <span>Loading session...</span>
          </div>
        )}
      </div>

      {/* Playback Controls */}
      <div className="session-controls">
        <div className="session-controls-row">
          {/* Play/Pause Button */}
          <button
            className="session-control-button"
            onClick={playbackState === 'playing' ? pause : play}
            aria-label={playbackState === 'playing' ? 'Pause' : 'Play'}
            type="button"
          >
            {playbackState === 'playing' ? '⏸' : '▶'}
          </button>

          {/* Restart Button */}
          <button
            className="session-control-button"
            onClick={restart}
            aria-label="Restart"
            type="button"
          >
            ↺
          </button>

          {/* Progress Bar */}
          <div
            className="session-progress-bar"
            onClick={handleProgressClick}
            role="slider"
            aria-valuemin={0}
            aria-valuemax={totalDuration}
            aria-valuenow={currentTime}
            tabIndex={0}
          >
            <div
              className="session-progress-fill"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          {/* Time Display */}
          <span className="session-time-display">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </span>

          {/* Speed Selector */}
          <select
            className="session-speed-selector"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as PlaybackSpeed)}
            aria-label="Playback speed"
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          {/* Skip Inactivity Toggle */}
          <button
            className={`session-control-button session-skip-toggle ${skipInactivity ? 'active' : ''}`}
            onClick={() => setSkipInactivity(!skipInactivity)}
            aria-label={skipInactivity ? 'Disable skip inactivity' : 'Enable skip inactivity'}
            aria-pressed={skipInactivity}
            title={skipInactivity ? 'Skip inactivity: ON' : 'Skip inactivity: OFF'}
            type="button"
          >
            ⏭
          </button>
        </div>
      </div>
    </div>
  );
};
