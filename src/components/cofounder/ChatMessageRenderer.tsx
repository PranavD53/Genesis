import React, { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface ChatMessageRendererProps {
  content: string;
  isUser: boolean;
}

// AI output can echo text from live web results, so rendered markdown is always sanitised.
DOMPurify.addHook('afterSanitizeAttributes', node => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export const ChatMessageRenderer: React.FC<ChatMessageRendererProps> = ({ content, isUser }) => {
  const htmlContent = useMemo(() => {
    if (!content || isUser) return '';
    try {
      const rawHtml = marked.parse(content, { breaks: true, gfm: true, async: false }) as string;
      return DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
    } catch {
      return DOMPurify.sanitize(content);
    }
  }, [content, isUser]);

  if (isUser) {
    return <span className="whitespace-pre-wrap">{content}</span>;
  }

  return (
    <div
      className="chat-markdown-content leading-relaxed space-y-2.5 text-xs"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
};
