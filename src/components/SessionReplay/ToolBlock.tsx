import { useState, type FC } from 'react';
import type { ProcessedBlock } from './types';

interface ToolBlockProps {
  block: ProcessedBlock;
  defaultOutputExpanded?: boolean;
}

export const ToolBlock: FC<ToolBlockProps> = ({ block, defaultOutputExpanded = false }) => {
  const { toolName, toolDescription, stdout, stderr, isError } = block.metadata || {};
  const [outputExpanded, setOutputExpanded] = useState(defaultOutputExpanded);
  const hasOutput = stdout || stderr;

  return (
    <div className={`tool-block ${isError ? 'tool-error' : ''}`}>
      {/* Tool header line */}
      <div className="tool-header">
        <span className="tool-icon">⚡</span>
        <span className="tool-name">{toolName}</span>
        {toolDescription && (
          <span className="tool-description">{toolDescription}</span>
        )}
      </div>

      {/* Command/input */}
      {block.content && (
        <div className="tool-command">
          <code>{block.content}</code>
        </div>
      )}

      {/* Collapsible Output */}
      {hasOutput && (
        <div className="tool-output-wrapper">
          <button
            className="tool-output-toggle"
            onClick={() => setOutputExpanded(!outputExpanded)}
            type="button"
          >
            <span className="tool-output-toggle-icon">{outputExpanded ? '▼' : '▶'}</span>
            <span className="tool-output-toggle-label">
              {outputExpanded ? 'Hide output' : 'Show output'}
            </span>
          </button>
          {outputExpanded && (
            <div className="tool-output">
              {stderr && <div className="tool-stderr">{stderr}</div>}
              {stdout && <div className="tool-stdout">{stdout}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
