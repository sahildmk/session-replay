import { useState, type FC } from 'react';

interface ThinkingBlockProps {
  content: string;
  defaultExpanded?: boolean;
}

export const ThinkingBlock: FC<ThinkingBlockProps> = ({
  content,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="thinking-block">
      <button
        className="thinking-header"
        onClick={() => setExpanded(!expanded)}
        type="button"
      >
        <span className="thinking-icon">{expanded ? '▼' : '▶'}</span>
        <span className="thinking-label">Thinking...</span>
      </button>
      {expanded && (
        <div className="thinking-content">
          {content}
        </div>
      )}
    </div>
  );
};
