import type { FC } from 'react';
import type { ProcessedMessage } from './types';
import { ThinkingBlock } from './ThinkingBlock';
import { ToolBlock } from './ToolBlock';
import { TextContent } from './TextContent';

interface MessageBlockProps {
  message: ProcessedMessage;
  showThinkingByDefault?: boolean;
}

export const MessageBlock: FC<MessageBlockProps> = ({
  message,
  showThinkingByDefault = false,
}) => {
  return (
    <div className={`message-block message-${message.role}`}>
      {message.blocks.map(block => {
        switch (block.type) {
          case 'thinking':
            return (
              <ThinkingBlock
                key={block.id}
                content={block.content}
                defaultExpanded={showThinkingByDefault}
              />
            );

          case 'tool_use':
            return <ToolBlock key={block.id} block={block} />;

          case 'text':
            return (
              <TextContent
                key={block.id}
                content={block.content}
                isUserText={false}
              />
            );

          case 'user_text':
            return (
              <TextContent
                key={block.id}
                content={block.content}
                isUserText={true}
              />
            );

          default:
            return null;
        }
      })}
    </div>
  );
};
