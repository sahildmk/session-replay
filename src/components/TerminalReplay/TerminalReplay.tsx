import type { FC } from 'react';
import { useTerminalReplay } from './useTerminalReplay';
import { TerminalDisplay } from './TerminalDisplay';
import { TerminalControls } from './TerminalControls';
import type { TerminalReplayProps } from './types';
import './TerminalReplay.css';

export const TerminalReplay: FC<TerminalReplayProps> = ({
  data,
  isUrl = false,
  autoPlay = true,
  initialSpeed = 1,
  width = 80,
  height = 24,
  onComplete,
  onStateChange,
  className = ''
}) => {
  const {
    displayContent,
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
    isLoading,
    error
  } = useTerminalReplay({
    data,
    isUrl,
    autoPlay,
    initialSpeed,
    onComplete,
    onStateChange
  });

  if (error) {
    return (
      <div className={`terminal-replay terminal-error ${className}`}>
        <p>Error loading recording: {error}</p>
      </div>
    );
  }

  return (
    <div className={`terminal-replay ${className}`}>
      {/* Terminal Header Bar */}
      <div className="terminal-header">
        <div className="terminal-buttons">
          <span className="terminal-button close" />
          <span className="terminal-button minimize" />
          <span className="terminal-button maximize" />
        </div>
        <span className="terminal-title">Terminal</span>
      </div>

      {/* Terminal Display Area */}
      <div className="terminal-display-wrapper">
        <TerminalDisplay
          content={displayContent}
          width={width}
          height={height}
          showCursor={playbackState === 'playing' || playbackState === 'paused'}
          cursorBlinking={playbackState === 'playing'}
        />

        {/* Loading Overlay */}
        {isLoading && (
          <div className="terminal-loading">
            <span>Loading...</span>
          </div>
        )}
      </div>

      {/* Playback Controls */}
      <TerminalControls
        playbackState={playbackState}
        speed={speed}
        progress={progress}
        currentTime={currentTime}
        totalDuration={totalDuration}
        onPlay={play}
        onPause={pause}
        onRestart={restart}
        onSpeedChange={setSpeed}
        onSeek={seek}
      />
    </div>
  );
};
