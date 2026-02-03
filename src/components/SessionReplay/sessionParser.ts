import type {
  SessionEntry,
  SessionRecording,
  ProcessedMessage,
  ProcessedBlock,
  ContentBlock,
  ToolUseContent,
  ToolResultContent,
} from './types';

/**
 * Parse Claude Code session JSONL data
 */
export function parseSessionRecording(jsonlData: string): SessionRecording {
  const lines = jsonlData.trim().split('\n').filter(line => line.trim());
  const entries: SessionEntry[] = [];

  // Parse all JSONL lines
  for (const line of lines) {
    try {
      const entry = JSON.parse(line) as SessionEntry;
      entries.push(entry);
    } catch {
      console.warn('Skipping malformed JSONL line');
    }
  }

  if (entries.length === 0) {
    return { messages: [], totalDuration: 0, startTime: new Date() };
  }

  // Sort by timestamp
  entries.sort((a, b) =>
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const startTime = new Date(entries[0].timestamp);
  const sessionId = entries[0].sessionId;
  const gitBranch = entries[0].gitBranch;

  // Build a map of tool results by tool_use_id for linking
  const toolResultMap = new Map<string, { content: string; isError: boolean; stdout?: string; stderr?: string }>();

  // First pass: collect tool results
  for (const entry of entries) {
    if (entry.type === 'user' && entry.message?.content) {
      const content = entry.message.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === 'tool_result') {
            const result = block as ToolResultContent;
            toolResultMap.set(result.tool_use_id, {
              content: result.content,
              isError: result.is_error ?? false,
              stdout: entry.toolUseResult?.stdout,
              stderr: entry.toolUseResult?.stderr,
            });
          }
        }
      }
    }
  }

  // Second pass: process messages
  const messages: ProcessedMessage[] = [];
  const seenUuids = new Set<string>();

  for (const entry of entries) {
    // Skip non-message types
    if (entry.type !== 'assistant' && entry.type !== 'user') continue;

    // Skip meta messages and duplicates
    if (entry.isMeta) continue;
    if (seenUuids.has(entry.uuid)) continue;
    seenUuids.add(entry.uuid);

    // Skip entries without message
    if (!entry.message) continue;

    const blocks = processContentBlocks(entry, toolResultMap);

    // Skip if no renderable blocks
    if (blocks.length === 0) continue;

    const timestamp = (new Date(entry.timestamp).getTime() - startTime.getTime()) / 1000;

    messages.push({
      id: entry.uuid,
      timestamp,
      absoluteTimestamp: new Date(entry.timestamp),
      role: entry.message.role,
      blocks,
    });
  }

  const totalDuration = messages.length > 0
    ? messages[messages.length - 1].timestamp
    : 0;

  return {
    messages,
    totalDuration,
    startTime,
    sessionId,
    gitBranch,
  };
}

function processContentBlocks(
  entry: SessionEntry,
  toolResultMap: Map<string, { content: string; isError: boolean; stdout?: string; stderr?: string }>
): ProcessedBlock[] {
  const blocks: ProcessedBlock[] = [];
  const content = entry.message?.content;

  if (!content) return blocks;

  // Handle string content (user plain text)
  if (typeof content === 'string') {
    // Skip command-related meta content
    if (content.includes('<local-command') || content.includes('<command-name>')) {
      return blocks;
    }
    blocks.push({
      id: `${entry.uuid}-text`,
      type: 'user_text',
      content: content,
    });
    return blocks;
  }

  // Handle array content
  for (let i = 0; i < content.length; i++) {
    const block = content[i] as ContentBlock;

    switch (block.type) {
      case 'thinking':
        blocks.push({
          id: `${entry.uuid}-thinking-${i}`,
          type: 'thinking',
          content: block.thinking,
        });
        break;

      case 'text':
        blocks.push({
          id: `${entry.uuid}-text-${i}`,
          type: 'text',
          content: block.text,
        });
        break;

      case 'tool_use': {
        const toolUse = block as ToolUseContent;
        const result = toolResultMap.get(toolUse.id);

        // Extract command and description from input
        const input = toolUse.input || {};
        const command = (input.command as string) || (input.file_path as string) || '';
        const description = (input.description as string) || '';

        blocks.push({
          id: `${entry.uuid}-tool-${i}`,
          type: 'tool_use',
          content: command || JSON.stringify(input, null, 2),
          metadata: {
            toolName: toolUse.name,
            toolDescription: description,
            toolUseId: toolUse.id,
            command,
            isError: result?.isError,
            stdout: result?.stdout || result?.content,
            stderr: result?.stderr,
          },
        });
        break;
      }

      case 'tool_result':
        // Tool results are handled inline with tool_use blocks
        // Only render standalone if orphaned
        break;
    }
  }

  return blocks;
}

/**
 * Fetch and parse session recording from URL
 */
export async function fetchSessionRecording(url: string): Promise<SessionRecording> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch recording: ${response.statusText}`);
  }
  const text = await response.text();
  return parseSessionRecording(text);
}
