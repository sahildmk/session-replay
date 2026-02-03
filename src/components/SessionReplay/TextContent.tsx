import type { FC } from 'react';

interface TextContentProps {
  content: string;
  isUserText?: boolean;
}

/**
 * Simple markdown-lite renderer for terminal display
 */
function renderMarkdown(text: string): string {
  let html = text
    // Escape HTML
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (```...```)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre class="code-block"><code class="lang-${lang || 'text'}">${code.trim()}</code></pre>`;
  });

  // Inline code (`...`)
  html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

  // Bold (**...** or __...__)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // Italic (*... or _...)
  html = html.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
  html = html.replace(/(?<!_)_([^_]+)_(?!_)/g, '<em>$1</em>');

  // Line breaks
  html = html.replace(/\n/g, '<br />');

  return html;
}

export const TextContent: FC<TextContentProps> = ({ content, isUserText = false }) => {
  const rendered = renderMarkdown(content);

  return (
    <div
      className={`text-content ${isUserText ? 'user-text' : 'assistant-text'}`}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
};
