import type { TerminalFrame, TerminalRecording, RecordingHeader } from '../components/TerminalReplay/types';

/**
 * Parse JSONL format terminal recording data
 */
export function parseJsonlRecording(jsonlData: string): TerminalRecording {
  const lines = jsonlData.trim().split('\n').filter(line => line.trim());

  if (lines.length === 0) {
    return { frames: [], totalDuration: 0 };
  }

  let header: RecordingHeader | undefined;
  const frames: TerminalFrame[] = [];
  let startIndex = 0;

  // Check if first line is a header (object, not array)
  try {
    const firstLine = JSON.parse(lines[0]);
    if (!Array.isArray(firstLine) && firstLine.version !== undefined) {
      header = firstLine as RecordingHeader;
      startIndex = 1;
    }
  } catch {
    // Not valid JSON header, treat as data
  }

  // Parse frames
  for (let i = startIndex; i < lines.length; i++) {
    try {
      const parsed = JSON.parse(lines[i]);

      if (Array.isArray(parsed)) {
        // asciinema format: [timestamp, eventType, content]
        const [timestamp, eventType, content] = parsed;
        frames.push({
          timestamp: Number(timestamp),
          content: String(content),
          eventType: eventType as 'o' | 'i'
        });
      } else if (typeof parsed === 'object' && parsed !== null) {
        // Alternative format: {timestamp, content} or {t, o}
        const timestamp = parsed.timestamp ?? parsed.t;
        const content = parsed.content ?? parsed.o ?? parsed.data;
        if (timestamp !== undefined && content !== undefined) {
          frames.push({
            timestamp: Number(timestamp),
            content: String(content),
            eventType: parsed.eventType ?? parsed.type
          });
        }
      }
    } catch {
      // Skip malformed lines
      console.warn(`Skipping malformed line ${i + 1}`);
    }
  }

  // Sort frames by timestamp
  frames.sort((a, b) => a.timestamp - b.timestamp);

  const totalDuration = frames.length > 0
    ? frames[frames.length - 1].timestamp
    : 0;

  return { header, frames, totalDuration };
}

/**
 * Fetch and parse JSONL from URL
 */
export async function fetchJsonlRecording(url: string): Promise<TerminalRecording> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch recording: ${response.statusText}`);
  }
  const text = await response.text();
  return parseJsonlRecording(text);
}
