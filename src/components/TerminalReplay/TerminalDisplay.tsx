import type { FC, CSSProperties } from 'react';

interface TerminalDisplayProps {
  content: string;
  width?: number;
  height?: number;
  showCursor?: boolean;
  cursorBlinking?: boolean;
}

/**
 * Basic ANSI escape sequence processing
 */
function processAnsiContent(content: string): string {
  // Escape HTML first
  let processed = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // ANSI color code to CSS style mapping
  const ansiStyles: Record<string, string> = {
    '0': '',  // Reset
    '1': 'font-weight: bold',
    '2': 'opacity: 0.7',
    '3': 'font-style: italic',
    '4': 'text-decoration: underline',
    '30': 'color: #000',
    '31': 'color: #e74c3c',
    '32': 'color: #2ecc71',
    '33': 'color: #f1c40f',
    '34': 'color: #3498db',
    '35': 'color: #9b59b6',
    '36': 'color: #1abc9c',
    '37': 'color: #ecf0f1',
    '90': 'color: #7f8c8d',
    '91': 'color: #ff6b6b',
    '92': 'color: #54e346',
    '93': 'color: #feca57',
    '94': 'color: #5f9ea0',
    '95': 'color: #c792ea',
    '96': 'color: #7fdbca',
    '97': 'color: #ffffff',
  };

  let openSpans = 0;

  // Replace ANSI sequences with spans
  // Pattern: ESC[...m where ESC is \x1b or \u001b
  processed = processed.replace(
    /\x1b\[([0-9;]*)m/g,
    (_, codes: string) => {
      if (!codes || codes === '0') {
        // Reset - close all open spans
        const closeSpans = '</span>'.repeat(openSpans);
        openSpans = 0;
        return closeSpans;
      }

      const codeList = codes.split(';');
      const styles = codeList
        .map(code => ansiStyles[code])
        .filter(Boolean)
        .join('; ');

      if (styles) {
        openSpans++;
        return `<span style="${styles}">`;
      }
      return '';
    }
  );

  // Close any remaining open spans
  processed += '</span>'.repeat(openSpans);

  return processed;
}

export const TerminalDisplay: FC<TerminalDisplayProps> = ({
  content,
  width = 80,
  height = 24,
  showCursor = true,
  cursorBlinking = true
}) => {
  const processedContent = processAnsiContent(content);

  const style: CSSProperties = {
    '--terminal-cols': width,
    '--terminal-rows': height
  } as CSSProperties;

  return (
    <div className="terminal-display" style={style}>
      <pre className="terminal-content">
        <span dangerouslySetInnerHTML={{ __html: processedContent }} />
        {showCursor && (
          <span className={`terminal-cursor ${cursorBlinking ? 'blinking' : ''}`}>
            &#9608;
          </span>
        )}
      </pre>
    </div>
  );
};
