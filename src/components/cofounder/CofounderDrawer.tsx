import React, { useState, useEffect, useRef } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { queryCofounder, getCofounderHistory, currentActiveProvider } from '../../services/api';
import { X, Send, Bot, User, RefreshCw, Lock } from 'lucide-react';
import { ChatMessageRenderer } from './ChatMessageRenderer';
import { ventureDisplayName } from '../../services/ventureName';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const CofounderDrawer: React.FC = () => {
  const { venture } = useVenture();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  // Non-modal panel: Escape closes it and focus returns to the launcher, but Tab may leave it.
  const panelRef = useDialog<HTMLDivElement>(isOpen, () => setIsOpen(false), { trapFocus: false });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const ventureId = (venture as any)?.id || null;
  const ventureKey = ventureId || venture.startupDetails.name || 'default';

  const initGreeting = () => {
    const ventureName = ventureDisplayName(venture.startupDetails, 'our venture');
    setMessages([
      {
        role: 'assistant',
        content: `Hey founder! I'm your private AI Cofounder for **${ventureName}**.\n\nOur chat history is AES-256-GCM encrypted and isolated strictly to your account. I have our complete Business DNA, 11-risk radar, unit economics, and live daily market alerts loaded. What should we stress-test next?`
      }
    ]);
  };

  // Reload strictly private per-user & per-business encrypted history whenever user or active venture changes
  useEffect(() => {
    let active = true;
    if (!user?.id) {
      initGreeting();
      return;
    }

    getCofounderHistory(ventureId, user.id, ventureKey).then(history => {
      if (!active) return;
      if (history && history.length > 0) {
        setMessages(history.map(h => ({ role: h.role, content: h.content })));
      } else {
        initGreeting();
      }
    });

    return () => {
      active = false;
    };
  }, [user?.id, ventureId, venture.startupDetails.name]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: query.trim() }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await queryCofounder(query.trim(), venture, messages, user?.id);
      setMessages([...newMessages, { role: 'assistant', content: response }]);
    } catch {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: "I ran into a temporary connection issue. Let's verify your AI API keys in `.env` and try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'How do we acquire our first 10 customers?',
    'What today’s news risk threatens us most?',
    'How can we extend cash runway to 18 months?',
    'What moat should we build first?'
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls="cofounder-panel"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-[#B8A7FF]/40 dark:border-[#B8A7FF]/40 light:border-[#D6AA35]/50 shadow-2xl hover:scale-105 active:scale-95 transition-all text-sm font-mono text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] print:hidden"
      >
        <div className="w-2.5 h-2.5 rounded-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] animate-pulse" />
        <Bot className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
        <span className="font-bold tracking-wider uppercase">AI COFOUNDER</span>
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id="cofounder-panel"
          role="dialog"
          aria-label="AI Cofounder chat"
          tabIndex={-1}
          className="fixed inset-0 sm:inset-auto sm:bottom-20 sm:right-6 z-50 w-full sm:w-[460px] h-[100dvh] sm:h-[600px] sm:max-h-[82vh] flex flex-col sm:rounded-3xl bg-[#0B0B0D]/95 dark:bg-[#0B0B0D]/95 light:bg-[#FFF9EE]/95 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] shadow-2xl backdrop-blur-2xl overflow-hidden font-mono text-left animate-in fade-in slide-in-from-bottom-5 duration-200 print:hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] bg-[#050505]/60 dark:bg-[#050505]/60 light:bg-[#F7F1E5]/60">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#B8A7FF]/20 dark:bg-[#B8A7FF]/20 light:bg-[#D6AA35]/20 flex items-center justify-center text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#65A30D]">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] uppercase">
                    AI Cofounder
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded uppercase font-semibold bg-[#B8A7FF]/20 dark:bg-[#B8A7FF]/20 light:bg-[#D6AA35]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#65A30D]">
                    {currentActiveProvider === 'gemini' ? 'Gemini' : currentActiveProvider === 'groq' ? 'Groq 120B' : 'Genesis'}
                  </span>
                </div>
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] flex items-center gap-1 mt-0.5">
                  <Lock className="w-3 h-3 text-emerald-400" />
                  Private • {ventureDisplayName(venture.startupDetails, 'Active Venture')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI Cofounder"
              className="p-2 rounded-full text-[#A7A7AD] hover:text-[#F5F5F5] hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div role="log" aria-live="polite" aria-label="Conversation" className="flex-1 overflow-y-auto p-4 space-y-3.5 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-full bg-[#B8A7FF]/20 dark:bg-[#B8A7FF]/20 light:bg-[#D6AA35]/20 flex items-center justify-center text-[#B8A7FF] shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`p-3.5 rounded-2xl max-w-[88%] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] font-medium rounded-tr-none'
                      : 'bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] rounded-tl-none'
                  }`}
                >
                  <ChatMessageRenderer content={msg.content} isUser={msg.role === 'user'} />
                </div>

                {msg.role === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-[#A7A7AD] shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5 items-center text-sm text-[#A7A7AD] p-2">
                <RefreshCw className="w-4 h-4 animate-spin text-[#B8A7FF]" />
                <span>Cofounder is analyzing venture context...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Suggestions */}
          <div className="px-4 py-2.5 border-t border-white/5 dark:border-white/5 light:border-[#E6D9C4] overflow-x-auto scrollbar-none flex gap-2">
            {quickPrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => handleSend(p)}
                disabled={loading}
                className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs bg-white/5 dark:bg-white/5 light:bg-[#FFFFFF] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] hover:text-[#B8A7FF] dark:hover:text-[#B8A7FF] light:hover:text-[#65A30D] transition-colors"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3.5 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] flex items-center gap-2 bg-[#050505]/60 dark:bg-[#050505]/60 light:bg-[#F7F1E5]/60"
          >
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask your private cofounder..."
              aria-label="Message your AI Cofounder"
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFFFFF] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] focus:outline-none focus:border-[#B8A7FF]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-3 rounded-xl bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] disabled:opacity-40 transition-all hover:scale-105 active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
